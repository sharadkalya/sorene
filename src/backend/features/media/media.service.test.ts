import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/integrations/storage/r2-storage', () => ({
  buildPublicUrl: (key: string) => `https://cdn.example.com/${key}`,
  createPresignedImageUpload: vi.fn(),
  getStoredObjectInfo: vi.fn(),
  isSupportedImageType: (type: string) => type === 'image/jpeg' || type === 'image/webp',
  MAX_IMAGE_BYTES: 10 * 1024 * 1024,
}));

import {
  createPresignedImageUpload,
  getStoredObjectInfo,
} from '@/backend/integrations/storage/r2-storage';
import { confirmImageUploads, presignImageUploads } from './media.service';

const createPresignedMock = vi.mocked(createPresignedImageUpload);
const getStoredObjectInfoMock = vi.mocked(getStoredObjectInfo);

const VALID_KEY = 'catalog/123e4567-e89b-12d3-a456-426614174000.webp';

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
  it('returns public urls for valid stored objects', async () => {
    getStoredObjectInfoMock.mockResolvedValue({ size: 2048, contentType: 'image/webp' });

    const result = await confirmImageUploads({ keys: [VALID_KEY] });

    expect(getStoredObjectInfoMock).toHaveBeenCalledWith(VALID_KEY);
    expect(result).toEqual([
      { key: VALID_KEY, url: `https://cdn.example.com/${VALID_KEY}`, size: 2048 },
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
  });
});
