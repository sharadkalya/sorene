import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/integrations/storage/r2-storage', () => ({
  buildPublicUrl: (key: string) => `https://cdn.example.com/${key}`,
  createPresignedImageUpload: vi.fn(),
  getStoredObjectInfo: vi.fn(),
  isSupportedImageType: (type: string) => type === 'image/jpeg' || type === 'image/webp',
  MAX_IMAGE_BYTES: 10 * 1024 * 1024,
  uploadImage: vi.fn(),
}));

vi.mock('./media.repository', () => ({
  upsertUploadedMediaImage: vi.fn(),
  getMediaImageById: vi.fn(),
  markStaleMediaImageFailed: vi.fn(),
  resetMediaImageForRetry: vi.fn(),
}));

import {
  createPresignedImageUpload,
  getStoredObjectInfo,
  uploadImage,
} from '@/backend/integrations/storage/r2-storage';
import * as mediaRepo from './media.repository';
import {
  confirmImageUploads,
  getMediaImageAssetById,
  presignImageUploads,
  retryMediaImageProcessing,
  uploadCatalogImageBuffer,
} from './media.service';
import type { MediaImageRecord } from './media.types';

const createPresignedMock = vi.mocked(createPresignedImageUpload);
const getStoredObjectInfoMock = vi.mocked(getStoredObjectInfo);
const uploadImageMock = vi.mocked(uploadImage);
const upsertMock = vi.mocked(mediaRepo.upsertUploadedMediaImage);
const getByIdMock = vi.mocked(mediaRepo.getMediaImageById);
const markStaleFailedMock = vi.mocked(mediaRepo.markStaleMediaImageFailed);
const resetForRetryMock = vi.mocked(mediaRepo.resetMediaImageForRetry);

const VALID_KEY = 'catalog/123e4567-e89b-12d3-a456-426614174000.webp';

function mediaRecord(overrides: Partial<MediaImageRecord> = {}): MediaImageRecord {
  return {
    id: 'img1',
    originalKey: VALID_KEY,
    originalUrl: `https://cdn.example.com/${VALID_KEY}`,
    originalWidth: null,
    originalHeight: null,
    originalFormat: null,
    originalSize: 2048,
    originalContentType: 'image/webp',
    variants: [],
    status: 'uploaded',
    error: null,
    attempts: 0,
    processingStartedAt: null,
    processedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('presignImageUploads', () => {
  it('issues one presigned upload per image in the catalog folder', async () => {
    createPresignedMock
      .mockResolvedValueOnce({
        key: VALID_KEY,
        url: `https://cdn.example.com/${VALID_KEY}`,
        uploadUrl: 'https://r2.example.com/upload/1',
      })
      .mockResolvedValueOnce({
        key: VALID_KEY,
        url: `https://cdn.example.com/${VALID_KEY}`,
        uploadUrl: 'https://r2.example.com/upload/2',
      });

    const result = await presignImageUploads({
      files: [
        { name: 'one.jpg', type: 'image/jpeg', size: 1024 },
        { name: 'two.webp', type: 'image/webp', size: 2048 },
      ],
    });

    expect(createPresignedMock).toHaveBeenNthCalledWith(1, {
      contentType: 'image/jpeg',
      folder: 'catalog',
    });
    expect(createPresignedMock).toHaveBeenNthCalledWith(2, {
      contentType: 'image/webp',
      folder: 'catalog',
    });
    expect(result).toHaveLength(2);
    expect(result[0].uploadUrl).toBe('https://r2.example.com/upload/1');
  });

  it('rejects unsupported image types', async () => {
    await expect(
      presignImageUploads({ files: [{ name: 'doc.pdf', type: 'application/pdf', size: 1024 }] }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(createPresignedMock).not.toHaveBeenCalled();
  });

  it('rejects oversized images and empty batches', async () => {
    await expect(
      presignImageUploads({
        files: [{ name: 'huge.jpg', type: 'image/jpeg', size: 11 * 1024 * 1024 }],
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    await expect(presignImageUploads({ files: [] })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });

    await expect(presignImageUploads({ files: 'not-an-array' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(createPresignedMock).not.toHaveBeenCalled();
  });

  it('rejects batches above the upload count limit', async () => {
    const files = Array.from({ length: 13 }, () => ({
      name: 'img.jpg',
      type: 'image/jpeg',
      size: 1024,
    }));

    await expect(presignImageUploads({ files })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
  });
});

describe('confirmImageUploads', () => {
  it('returns public urls and registers an uploaded image record', async () => {
    getStoredObjectInfoMock.mockResolvedValue({ size: 2048, contentType: 'image/webp' });
    upsertMock.mockResolvedValue(mediaRecord());

    const result = await confirmImageUploads({ keys: [VALID_KEY] });

    expect(getStoredObjectInfoMock).toHaveBeenCalledWith(VALID_KEY);
    expect(upsertMock).toHaveBeenCalledWith({
      originalKey: VALID_KEY,
      originalUrl: `https://cdn.example.com/${VALID_KEY}`,
      originalSize: 2048,
      originalContentType: 'image/webp',
    });
    expect(result).toEqual([
      expect.objectContaining({
        id: 'img1',
        key: VALID_KEY,
        url: `https://cdn.example.com/${VALID_KEY}`,
        size: 2048,
        status: 'uploaded',
      }),
    ]);
  });

  it('rejects keys outside the catalog upload pattern', async () => {
    await expect(confirmImageUploads({ keys: ['avatars/abc.png'] })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    await expect(confirmImageUploads({ keys: ['catalog/../secret.png'] })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(getStoredObjectInfoMock).not.toHaveBeenCalled();
  });

  it('rejects missing, oversized and unsupported stored objects', async () => {
    getStoredObjectInfoMock.mockResolvedValueOnce(null);
    await expect(confirmImageUploads({ keys: [VALID_KEY] })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Uploaded image was not found.',
    });

    getStoredObjectInfoMock.mockResolvedValueOnce({
      size: 11 * 1024 * 1024,
      contentType: 'image/webp',
    });
    await expect(confirmImageUploads({ keys: [VALID_KEY] })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });

    getStoredObjectInfoMock.mockResolvedValueOnce({ size: 1024, contentType: 'application/pdf' });
    await expect(confirmImageUploads({ keys: [VALID_KEY] })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Unsupported image type: application/pdf',
    });
    expect(upsertMock).not.toHaveBeenCalled();
  });
});

describe('uploadCatalogImageBuffer', () => {
  it('uploads through the storage fallback and registers the image', async () => {
    uploadImageMock.mockResolvedValue({
      key: VALID_KEY,
      url: `https://cdn.example.com/${VALID_KEY}`,
    });
    upsertMock.mockResolvedValue(mediaRecord());

    const buffer = Buffer.from('image-bytes');
    const result = await uploadCatalogImageBuffer({ buffer, contentType: 'image/webp' });

    expect(uploadImageMock).toHaveBeenCalledWith({
      buffer,
      contentType: 'image/webp',
      folder: 'catalog',
    });
    expect(upsertMock).toHaveBeenCalledWith({
      originalKey: VALID_KEY,
      originalUrl: `https://cdn.example.com/${VALID_KEY}`,
      originalSize: buffer.length,
      originalContentType: 'image/webp',
    });
    expect(result.key).toBe(VALID_KEY);
  });

  it('rejects unsupported types and empty buffers', async () => {
    await expect(
      uploadCatalogImageBuffer({ buffer: Buffer.from('x'), contentType: 'application/pdf' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(
      uploadCatalogImageBuffer({ buffer: Buffer.alloc(0), contentType: 'image/webp' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(uploadImageMock).not.toHaveBeenCalled();
  });
});

describe('getMediaImageAssetById', () => {
  it('returns the image record', async () => {
    getByIdMock.mockResolvedValue(mediaRecord({ status: 'ready' }));
    await expect(getMediaImageAssetById('img1')).resolves.toMatchObject({ status: 'ready' });
  });

  it('throws not found for missing images', async () => {
    getByIdMock.mockResolvedValue(null);
    await expect(getMediaImageAssetById('missing')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('marks stale processing records as failed', async () => {
    const stale = mediaRecord({
      status: 'processing',
      processingStartedAt: '2020-01-01T00:00:00.000Z',
    });
    const failed = mediaRecord({ status: 'failed', error: 'Image processing timed out. Retry to try again.' });
    getByIdMock.mockResolvedValueOnce(stale).mockResolvedValueOnce(failed);
    markStaleFailedMock.mockResolvedValue(failed);

    const result = await getMediaImageAssetById('img1');

    expect(markStaleFailedMock).toHaveBeenCalledWith(
      'img1',
      expect.any(Date),
      'Image processing timed out. Retry to try again.',
    );
    expect(result.status).toBe('failed');
  });

  it('does not expire an active processing record', async () => {
    getByIdMock.mockResolvedValue(
      mediaRecord({ status: 'processing', processingStartedAt: new Date().toISOString() }),
    );
    await expect(getMediaImageAssetById('img1')).resolves.toMatchObject({ status: 'processing' });
    expect(markStaleFailedMock).not.toHaveBeenCalled();
  });

  it('marks old uploaded records as failed so queued work cannot stay stuck', async () => {
    const staleUpload = mediaRecord({
      status: 'uploaded',
      createdAt: '2020-01-01T00:00:00.000Z',
    });
    const failed = mediaRecord({ status: 'failed', error: 'Image processing timed out. Retry to try again.' });
    getByIdMock.mockResolvedValueOnce(staleUpload).mockResolvedValueOnce(failed);
    markStaleFailedMock.mockResolvedValue(failed);

    const result = await getMediaImageAssetById('img1');

    expect(markStaleFailedMock).toHaveBeenCalledWith(
      'img1',
      expect.any(Date),
      'Image processing timed out. Retry to try again.',
    );
    expect(result.status).toBe('failed');
  });
});

describe('retryMediaImageProcessing', () => {
  it('resets failed images so processing can run again', async () => {
    getByIdMock.mockResolvedValue(mediaRecord({ status: 'failed', error: 'Corrupted image.' }));
    resetForRetryMock.mockResolvedValue(mediaRecord({ status: 'uploaded' }));

    const result = await retryMediaImageProcessing('img1');

    expect(resetForRetryMock).toHaveBeenCalledWith('img1', expect.any(Date));
    expect(result.status).toBe('uploaded');
  });

  it('returns ready images without reprocessing', async () => {
    getByIdMock.mockResolvedValue(mediaRecord({ status: 'ready' }));
    const result = await retryMediaImageProcessing('img1');
    expect(result.status).toBe('ready');
    expect(resetForRetryMock).not.toHaveBeenCalled();
  });

  it('rejects retrying an active processing record', async () => {
    getByIdMock.mockResolvedValue(
      mediaRecord({ status: 'processing', processingStartedAt: new Date().toISOString() }),
    );
    await expect(retryMediaImageProcessing('img1')).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(resetForRetryMock).not.toHaveBeenCalled();
  });

  it('throws not found for missing images', async () => {
    getByIdMock.mockResolvedValue(null);
    await expect(retryMediaImageProcessing('missing')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
