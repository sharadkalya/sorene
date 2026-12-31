import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/integrations/database/connection', () => ({
  getMongoConnection: vi.fn(),
}));

vi.mock('@/backend/integrations/database/models/MediaImage', () => ({
  default: {
    findOneAndUpdate: vi.fn(),
    findById: vi.fn(),
    findOne: vi.fn(),
    find: vi.fn(),
  },
}));

import { getMongoConnection } from '@/backend/integrations/database/connection';
import MediaImageModel from '@/backend/integrations/database/models/MediaImage';
import {
  claimMediaImageForProcessing,
  getMediaImageById,
  getMediaImageByKey,
  listMediaImagesByUrls,
  markMediaImageFailed,
  markMediaImageReady,
  markStaleMediaImageFailed,
  resetMediaImageForRetry,
  toImageAsset,
  upsertUploadedMediaImage,
} from './media.repository';

const connectionMock = vi.mocked(getMongoConnection);
const findOneAndUpdateMock = vi.mocked(MediaImageModel.findOneAndUpdate);
const findByIdMock = vi.mocked(MediaImageModel.findById);
const findOneMock = vi.mocked(MediaImageModel.findOne);
const findMock = vi.mocked(MediaImageModel.find);

const VALID_ID = '507f1f77bcf86cd799439011';
const KEY = 'catalog/123e4567-e89b-12d3-a456-426614174000.jpg';

function doc(overrides: Record<string, unknown> = {}) {
  return {
    _id: { toString: () => VALID_ID },
    originalKey: KEY,
    originalUrl: `https://cdn.example.com/${KEY}`,
    originalWidth: null,
    originalHeight: null,
    originalFormat: null,
    originalSize: 2048,
    originalContentType: 'image/jpeg',
    variants: [],
    placeholder: null,
    status: 'uploaded',
    error: null,
    attempts: 0,
    processingStartedAt: null,
    processedAt: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function queryResolution(docValue: unknown) {
  return { exec: vi.fn().mockResolvedValue(docValue) } as never;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('media.repository records', () => {
  it('upserts uploaded images idempotently by originalKey', async () => {
    findOneAndUpdateMock.mockReturnValue(queryResolution(doc()));

    const result = await upsertUploadedMediaImage({
      originalKey: KEY,
      originalUrl: `https://cdn.example.com/${KEY}`,
      originalSize: 2048,
      originalContentType: 'image/jpeg',
    });

    expect(connectionMock).toHaveBeenCalled();
    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { originalKey: KEY },
      expect.objectContaining({
        $setOnInsert: expect.objectContaining({
          originalKey: KEY,
          status: 'uploaded',
          variants: [],
        }),
      }),
      expect.objectContaining({ upsert: true, new: true }),
    );
    expect(result).toMatchObject({ id: VALID_ID, status: 'uploaded', originalKey: KEY });
  });

  it('maps records and strips internal fields for consumers', async () => {
    findByIdMock.mockReturnValue(queryResolution(doc({ attempts: 2 })));
    findOneMock.mockReturnValue(queryResolution(doc({ status: 'ready' })));
    findMock.mockReturnValue(queryResolution([doc()]));

    const byId = await getMediaImageById(VALID_ID);
    const byKey = await getMediaImageByKey(KEY);
    const byUrls = await listMediaImagesByUrls([`https://cdn.example.com/${KEY}`]);

    expect(byId?.attempts).toBe(2);
    expect(byKey?.status).toBe('ready');
    expect(byUrls).toHaveLength(1);
    expect(toImageAsset(byId!)).not.toHaveProperty('attempts');
    expect(toImageAsset(byId!)).not.toHaveProperty('originalContentType');
  });

  it('skips queries for invalid ids and empty url lists', async () => {
    await expect(getMediaImageById('not-an-id')).resolves.toBeNull();
    await expect(listMediaImagesByUrls([])).resolves.toEqual([]);
    expect(findByIdMock).not.toHaveBeenCalled();
    expect(findMock).not.toHaveBeenCalled();
  });
});

describe('media.repository processing transitions', () => {
  it('atomically claims uploaded, failed, and stale processing records', async () => {
    findOneAndUpdateMock.mockReturnValue(queryResolution(doc({ status: 'processing', attempts: 1 })));
    const staleBefore = new Date('2026-01-01T00:00:00.000Z');

    const claimed = await claimMediaImageForProcessing(KEY, staleBefore);

    const [filter, update, options] = findOneAndUpdateMock.mock.calls[0];
    expect(filter).toMatchObject({
      originalKey: KEY,
      $or: [
        { status: { $in: ['uploaded', 'failed'] } },
        expect.objectContaining({ status: 'processing' }),
      ],
    });
    expect(update).toMatchObject({
      $set: expect.objectContaining({ status: 'processing', error: null }),
      $inc: { attempts: 1 },
    });
    expect(options).toMatchObject({ new: true });
    expect(claimed?.status).toBe('processing');
  });

  it('returns null when another worker holds an active lease', async () => {
    findOneAndUpdateMock.mockReturnValue(queryResolution(null));
    await expect(claimMediaImageForProcessing(KEY, new Date())).resolves.toBeNull();
  });

  it('marks ready only after processing and stores variant metadata', async () => {
    const variants = [
      {
        key: 'catalog/a-320.webp',
        url: 'https://cdn.example.com/catalog/a-320.webp',
        width: 320,
        height: 200,
        format: 'webp',
        size: 400,
      },
    ];
    findOneAndUpdateMock.mockReturnValue(queryResolution(doc({ status: 'ready', variants })));

    const result = await markMediaImageReady(VALID_ID, {
      originalWidth: 1200,
      originalHeight: 800,
      originalFormat: 'jpeg',
      originalSize: 2048,
      variants,
      placeholder: 'data:image/webp;base64,cHJldmlldw==',
    });

    const [filter, update] = findOneAndUpdateMock.mock.calls[0];
    expect(filter).toEqual({ _id: VALID_ID, status: 'processing' });
    expect(update).toMatchObject({
      $set: expect.objectContaining({
        status: 'ready',
        error: null,
        originalWidth: 1200,
        originalHeight: 800,
        originalFormat: 'jpeg',
        variants,
        placeholder: 'data:image/webp;base64,cHJldmlldw==',
      }),
    });
    expect(result?.variants).toEqual(variants);
  });

  it('marks processing failures so records do not remain stuck', async () => {
    findOneAndUpdateMock
      .mockReturnValueOnce(queryResolution(doc({ status: 'failed', error: 'Corrupted image.' })))
      .mockReturnValueOnce(queryResolution(doc({ status: 'failed', error: 'Timed out.' })));
    const staleBefore = new Date();

    const failed = await markMediaImageFailed(VALID_ID, 'Corrupted image.');
    const stale = await markStaleMediaImageFailed(VALID_ID, staleBefore, 'Timed out.');

    expect(findOneAndUpdateMock.mock.calls[0][1]).toMatchObject({
      $set: expect.objectContaining({ status: 'failed', error: 'Corrupted image.' }),
    });
    expect(findOneAndUpdateMock.mock.calls[1][0]).toMatchObject({
      _id: VALID_ID,
      $or: expect.arrayContaining([
        expect.objectContaining({ status: 'processing' }),
        expect.objectContaining({ status: 'uploaded' }),
      ]),
    });
    expect(failed?.status).toBe('failed');
    expect(stale?.error).toBe('Timed out.');
  });

  it('resets failed or stale images for retry without reusing stale variants', async () => {
    findOneAndUpdateMock.mockReturnValue(
      queryResolution(doc({ status: 'uploaded', variants: [], error: null, attempts: 2 })),
    );
    const staleBefore = new Date();

    const result = await resetMediaImageForRetry(VALID_ID, staleBefore);

    const [filter, update] = findOneAndUpdateMock.mock.calls[0] as unknown as [
      Record<string, unknown>,
      Record<string, unknown>,
    ];
    expect(filter._id).toBe(VALID_ID);
    expect(update).toMatchObject({
      $set: expect.objectContaining({
        status: 'uploaded',
        error: null,
        variants: [],
        processingStartedAt: null,
      }),
    });
    expect(result?.status).toBe('uploaded');
  });
});
