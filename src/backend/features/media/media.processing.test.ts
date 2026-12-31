import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/server', () => ({
  after: vi.fn(),
}));

vi.mock('@/backend/cache', () => ({
  revalidateCatalogCache: vi.fn(),
}));

vi.mock('@/common/env', () => ({
  getImageWebpQuality: vi.fn(() => 85),
}));

vi.mock('@/backend/integrations/storage/r2-storage', () => ({
  buildPublicUrl: (key: string) => `https://cdn.example.com/${key}`,
  getStoredObject: vi.fn(),
  putStoredObject: vi.fn(),
  deleteObjectKeys: vi.fn(),
}));

vi.mock('@/backend/integrations/images/image-processor', async () => {
  const actual = await vi.importActual<
    typeof import('@/backend/integrations/images/image-processor')
  >('@/backend/integrations/images/image-processor');
  return {
    ...actual,
    processImageBuffer: vi.fn(),
  };
});

vi.mock('./media.repository', () => ({
  claimMediaImageForProcessing: vi.fn(),
  getMediaImageByKey: vi.fn(),
  markMediaImageReady: vi.fn(),
  markMediaImageFailed: vi.fn(),
}));

import { after } from 'next/server';
import { revalidateCatalogCache } from '@/backend/cache';
import {
  deleteObjectKeys,
  getStoredObject,
  putStoredObject,
} from '@/backend/integrations/storage/r2-storage';
import {
  ImageProcessingError,
  processImageBuffer,
} from '@/backend/integrations/images/image-processor';
import {
  buildImageVariantKey,
  processMediaImage,
  scheduleMediaImageProcessing,
} from './media.processing';
import * as mediaRepo from './media.repository';
import type { MediaImageRecord } from './media.types';

const claimMock = vi.mocked(mediaRepo.claimMediaImageForProcessing);
const getByKeyMock = vi.mocked(mediaRepo.getMediaImageByKey);
const markReadyMock = vi.mocked(mediaRepo.markMediaImageReady);
const markFailedMock = vi.mocked(mediaRepo.markMediaImageFailed);
const getStoredMock = vi.mocked(getStoredObject);
const putStoredMock = vi.mocked(putStoredObject);
const deleteKeysMock = vi.mocked(deleteObjectKeys);
const processBufferMock = vi.mocked(processImageBuffer);
const afterMock = vi.mocked(after);
const revalidateCatalogCacheMock = vi.mocked(revalidateCatalogCache);

const ORIGINAL_KEY = 'catalog/123e4567-e89b-12d3-a456-426614174000.jpg';

function record(overrides: Partial<MediaImageRecord> = {}): MediaImageRecord {
  return {
    id: 'img1',
    originalKey: ORIGINAL_KEY,
    originalUrl: `https://cdn.example.com/${ORIGINAL_KEY}`,
    originalWidth: null,
    originalHeight: null,
    originalFormat: null,
    originalSize: 2048,
    originalContentType: 'image/jpeg',
    variants: [],
    status: 'processing',
    error: null,
    attempts: 1,
    processingStartedAt: new Date().toISOString(),
    processedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

const processed = {
  original: { width: 1200, height: 800, format: 'jpeg', size: 1024 },
  variants: [
    { width: 320, height: 213, format: 'webp' as const, buffer: Buffer.from('v320') },
    { width: 640, height: 427, format: 'webp' as const, buffer: Buffer.from('v640') },
  ],
  placeholder: 'data:image/webp;base64,cHJldmlldw==',
};

beforeEach(() => {
  vi.clearAllMocks();
  claimMock.mockResolvedValue(record());
  getStoredMock.mockResolvedValue({
    buffer: Buffer.from('original'),
    contentType: 'image/jpeg',
    size: 8,
  });
  processBufferMock.mockResolvedValue(processed);
  putStoredMock.mockImplementation(async (input) => ({
    key: input.key,
    url: `https://cdn.example.com/${input.key}`,
  }));
  deleteKeysMock.mockResolvedValue({ deleted: 1, failed: 0 });
});

describe('buildImageVariantKey', () => {
  it('builds deterministic keys from the original key', () => {
    expect(buildImageVariantKey(ORIGINAL_KEY, 320)).toBe(
      'catalog/123e4567-e89b-12d3-a456-426614174000-320.webp',
    );
  });
});

describe('processMediaImage', () => {
  it('uploads webp variants at deterministic keys then marks the image ready', async () => {
    const ready = record({
      status: 'ready',
      originalWidth: 1200,
      originalHeight: 800,
      originalFormat: 'jpeg',
      variants: [
        {
          key: buildImageVariantKey(ORIGINAL_KEY, 320),
          url: 'https://cdn.example.com/catalog/123e4567-e89b-12d3-a456-426614174000-320.webp',
          width: 320,
          height: 213,
          format: 'webp',
          size: 4,
        },
        {
          key: buildImageVariantKey(ORIGINAL_KEY, 640),
          url: 'https://cdn.example.com/catalog/123e4567-e89b-12d3-a456-426614174000-640.webp',
          width: 640,
          height: 427,
          format: 'webp',
          size: 4,
        },
      ],
    });
    markReadyMock.mockResolvedValue(ready);

    const result = await processMediaImage(ORIGINAL_KEY);

    expect(processBufferMock).toHaveBeenCalledWith(
      Buffer.from('original'),
      expect.objectContaining({ expectedContentType: 'image/jpeg', quality: 85 }),
    );
    expect(putStoredMock).toHaveBeenNthCalledWith(1, {
      key: 'catalog/123e4567-e89b-12d3-a456-426614174000-320.webp',
      buffer: Buffer.from('v320'),
      contentType: 'image/webp',
    });
    expect(putStoredMock).toHaveBeenNthCalledWith(2, {
      key: 'catalog/123e4567-e89b-12d3-a456-426614174000-640.webp',
      buffer: Buffer.from('v640'),
      contentType: 'image/webp',
    });
    expect(markReadyMock).toHaveBeenCalledWith('img1', {
      originalWidth: 1200,
      originalHeight: 800,
      originalFormat: 'jpeg',
      originalSize: 1024,
      variants: ready.variants,
      placeholder: processed.placeholder,
    });
    expect(markFailedMock).not.toHaveBeenCalled();
    expect(deleteKeysMock).not.toHaveBeenCalled();
    expect(revalidateCatalogCacheMock).toHaveBeenCalled();
    expect(result?.status).toBe('ready');
  });

  it('is idempotent when the image is already claimed or ready', async () => {
    const ready = record({ status: 'ready' });
    claimMock.mockResolvedValue(null);
    getByKeyMock.mockResolvedValue(ready);

    const result = await processMediaImage(ORIGINAL_KEY);

    expect(result).toBe(ready);
    expect(getStoredMock).not.toHaveBeenCalled();
    expect(putStoredMock).not.toHaveBeenCalled();
    expect(markReadyMock).not.toHaveBeenCalled();
  });

  it('records corrupted or unsupported image failures without leaving processing state', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    processBufferMock.mockRejectedValue(new ImageProcessingError('Image file is corrupted or could not be read.'));
    markFailedMock.mockResolvedValue(record({ status: 'failed', error: 'Image file is corrupted or could not be read.' }));

    const result = await processMediaImage(ORIGINAL_KEY);

    expect(markFailedMock).toHaveBeenCalledWith('img1', 'Image file is corrupted or could not be read.');
    expect(markReadyMock).not.toHaveBeenCalled();
    expect(result?.status).toBe('failed');
  });

  it('cleans up partial variants when storing a variant fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    putStoredMock
      .mockResolvedValueOnce({
        key: 'catalog/123e4567-e89b-12d3-a456-426614174000-320.webp',
        url: 'https://cdn.example.com/catalog/123e4567-e89b-12d3-a456-426614174000-320.webp',
      })
      .mockRejectedValueOnce(new Error('bucket unavailable'));
    markFailedMock.mockResolvedValue(
      record({ status: 'failed', error: 'Could not store optimized image variants.' }),
    );

    const result = await processMediaImage(ORIGINAL_KEY);

    expect(deleteKeysMock).toHaveBeenCalledWith([
      'catalog/123e4567-e89b-12d3-a456-426614174000-320.webp',
    ]);
    expect(markFailedMock).toHaveBeenCalledWith('img1', 'Could not store optimized image variants.');
    expect(markReadyMock).not.toHaveBeenCalled();
    expect(result?.status).toBe('failed');
  });

  it('handles missing originals and storage read failures', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    markFailedMock.mockResolvedValue(record({ status: 'failed' }));

    getStoredMock.mockResolvedValueOnce(null);
    await processMediaImage(ORIGINAL_KEY);
    expect(markFailedMock).toHaveBeenLastCalledWith('img1', 'Original image was not found in storage.');

    getStoredMock.mockRejectedValueOnce(new Error('timeout'));
    await processMediaImage(ORIGINAL_KEY);
    expect(markFailedMock).toHaveBeenLastCalledWith(
      'img1',
      'Could not read the original image from storage.',
    );
  });

  it('reuses deterministic variant keys across retries without duplicate assets', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    putStoredMock
      .mockResolvedValueOnce({
        key: 'catalog/123e4567-e89b-12d3-a456-426614174000-320.webp',
        url: 'https://cdn.example.com/catalog/123e4567-e89b-12d3-a456-426614174000-320.webp',
      })
      .mockRejectedValueOnce(new Error('storage failed'));
    markFailedMock.mockResolvedValue(record({ status: 'failed' }));

    await processMediaImage(ORIGINAL_KEY);
    const firstAttemptKeys = putStoredMock.mock.calls.map(([input]) => input.key);

    putStoredMock.mockImplementation(async (input) => ({
      key: input.key,
      url: `https://cdn.example.com/${input.key}`,
    }));
    markReadyMock.mockResolvedValue(record({ status: 'ready' }));
    claimMock.mockResolvedValue(record({ attempts: 2 }));

    await processMediaImage(ORIGINAL_KEY);
    const secondAttemptKeys = putStoredMock.mock.calls.slice(-2).map(([input]) => input.key);

    expect(secondAttemptKeys).toEqual(firstAttemptKeys);
  });
});

describe('scheduleMediaImageProcessing', () => {
  it('defers processing after the response and deduplicates keys', async () => {
    let scheduled: (() => Promise<void>) | undefined;
    afterMock.mockImplementation(((callback: unknown) => {
      scheduled = callback as () => Promise<void>;
    }) as never);
    markReadyMock.mockResolvedValue(record({ status: 'ready' }));

    scheduleMediaImageProcessing([ORIGINAL_KEY, ORIGINAL_KEY, '']);
    expect(afterMock).toHaveBeenCalledTimes(1);
    expect(scheduled).toBeTypeOf('function');

    await scheduled?.();
    expect(processBufferMock).toHaveBeenCalledTimes(1);
  });

  it('does nothing for empty key lists', () => {
    scheduleMediaImageProcessing([]);
    expect(afterMock).not.toHaveBeenCalled();
  });
});
