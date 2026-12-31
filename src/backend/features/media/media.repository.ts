import mongoose from 'mongoose';
import { getMongoConnection } from '@/backend/integrations/database/connection';
import MediaImageModel, {
  type IMediaImage,
  type IMediaImageVariant,
} from '@/backend/integrations/database/models/MediaImage';
import type { ImageAsset, ImageVariant } from '@/common/media';
import type { MediaImageRecord } from './media.types';

type DocWithId<T> = T & { _id: { toString(): string } };

function toVariant(variant: IMediaImageVariant): ImageVariant {
  return {
    key: variant.key,
    url: variant.url,
    width: variant.width,
    height: variant.height,
    format: variant.format,
    size: variant.size,
  };
}

function toMediaImageRecord(doc: DocWithId<IMediaImage>): MediaImageRecord {
  return {
    id: doc._id.toString(),
    originalKey: doc.originalKey,
    originalUrl: doc.originalUrl,
    originalWidth: doc.originalWidth ?? null,
    originalHeight: doc.originalHeight ?? null,
    originalFormat: doc.originalFormat ?? null,
    originalSize: doc.originalSize ?? 0,
    originalContentType: doc.originalContentType ?? '',
    variants: (doc.variants ?? []).map(toVariant),
    placeholder: doc.placeholder ?? null,
    status: doc.status,
    error: doc.error ?? null,
    attempts: doc.attempts ?? 0,
    processingStartedAt: doc.processingStartedAt?.toISOString() ?? null,
    processedAt: doc.processedAt?.toISOString() ?? null,
    createdAt: doc.createdAt?.toISOString() ?? '',
    updatedAt: doc.updatedAt?.toISOString() ?? '',
  };
}

/** Strip internal processing bookkeeping for catalog/storefront consumers. */
export function toImageAsset(record: MediaImageRecord): ImageAsset {
  return {
    id: record.id,
    originalKey: record.originalKey,
    originalUrl: record.originalUrl,
    originalWidth: record.originalWidth,
    originalHeight: record.originalHeight,
    originalFormat: record.originalFormat,
    originalSize: record.originalSize,
    variants: record.variants,
    placeholder: record.placeholder ?? null,
    status: record.status,
    error: record.error,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export interface UploadedMediaImageInput {
  originalKey: string;
  originalUrl: string;
  originalSize: number;
  originalContentType: string;
}

/** Idempotently create the uploaded record for an original R2 object. */
export async function upsertUploadedMediaImage(
  input: UploadedMediaImageInput,
): Promise<MediaImageRecord> {
  await getMongoConnection();
  const doc = await MediaImageModel.findOneAndUpdate(
    { originalKey: input.originalKey },
    {
      $setOnInsert: {
        originalKey: input.originalKey,
        originalUrl: input.originalUrl,
        originalWidth: null,
        originalHeight: null,
        originalFormat: null,
        originalSize: input.originalSize,
        originalContentType: input.originalContentType,
        variants: [],
        status: 'uploaded',
        error: null,
        attempts: 0,
        processingStartedAt: null,
        processedAt: null,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).exec();
  return toMediaImageRecord(doc as unknown as DocWithId<IMediaImage>);
}

export async function getMediaImageById(id: string): Promise<MediaImageRecord | null> {
  if (!mongoose.isValidObjectId(id)) return null;
  await getMongoConnection();
  const doc = await MediaImageModel.findById(id).exec();
  return doc ? toMediaImageRecord(doc as unknown as DocWithId<IMediaImage>) : null;
}

export async function getMediaImageByKey(key: string): Promise<MediaImageRecord | null> {
  await getMongoConnection();
  const doc = await MediaImageModel.findOne({ originalKey: key }).exec();
  return doc ? toMediaImageRecord(doc as unknown as DocWithId<IMediaImage>) : null;
}

export async function listMediaImagesByUrls(urls: string[]): Promise<MediaImageRecord[]> {
  const uniqueUrls = [...new Set(urls.filter(Boolean))];
  if (uniqueUrls.length === 0) return [];
  await getMongoConnection();
  const docs = await MediaImageModel.find({ originalUrl: { $in: uniqueUrls } }).exec();
  return docs.map((doc) => toMediaImageRecord(doc as unknown as DocWithId<IMediaImage>));
}

export async function listMediaAssetsByUrls(urls: string[]): Promise<ImageAsset[]> {
  return (await listMediaImagesByUrls(urls)).map(toImageAsset);
}

const RETRYABLE_STATUSES = ['uploaded', 'failed'];

/** Atomically claim an image for processing, allowing stale processing leases to retry. */
export async function claimMediaImageForProcessing(
  key: string,
  staleBefore: Date,
): Promise<MediaImageRecord | null> {
  await getMongoConnection();
  const doc = await MediaImageModel.findOneAndUpdate(
    {
      originalKey: key,
      $or: [
        { status: { $in: RETRYABLE_STATUSES } },
        {
          status: 'processing',
          $or: [
            { processingStartedAt: null },
            { processingStartedAt: { $lt: staleBefore } },
          ],
        },
      ],
    },
    {
      $set: {
        status: 'processing',
        error: null,
        processingStartedAt: new Date(),
      },
      $inc: { attempts: 1 },
    },
    { new: true, runValidators: true },
  ).exec();
  return doc ? toMediaImageRecord(doc as unknown as DocWithId<IMediaImage>) : null;
}

export interface ReadyMediaImageInput {
  originalWidth: number;
  originalHeight: number;
  originalFormat: string;
  originalSize: number;
  variants: ImageVariant[];
  placeholder?: string | null;
}

/** Persist processed metadata only after the image reaches the ready state. */
export async function markMediaImageReady(
  id: string,
  input: ReadyMediaImageInput,
): Promise<MediaImageRecord | null> {
  await getMongoConnection();
  const doc = await MediaImageModel.findOneAndUpdate(
    { _id: id, status: 'processing' },
    {
      $set: {
        status: 'ready',
        error: null,
        originalWidth: input.originalWidth,
        originalHeight: input.originalHeight,
        originalFormat: input.originalFormat,
        originalSize: input.originalSize,
        variants: input.variants,
        placeholder: input.placeholder ?? null,
        processingStartedAt: null,
        processedAt: new Date(),
      },
    },
    { new: true, runValidators: true },
  ).exec();
  return doc ? toMediaImageRecord(doc as unknown as DocWithId<IMediaImage>) : null;
}

export async function markMediaImageFailed(
  id: string,
  error: string,
): Promise<MediaImageRecord | null> {
  await getMongoConnection();
  const doc = await MediaImageModel.findOneAndUpdate(
    { _id: id, status: { $in: ['uploaded', 'processing'] } },
    {
      $set: {
        status: 'failed',
        error,
        processingStartedAt: null,
        processedAt: new Date(),
      },
    },
    { new: true, runValidators: true },
  ).exec();
  return doc ? toMediaImageRecord(doc as unknown as DocWithId<IMediaImage>) : null;
}

/** Fail a processing record whose lease expired so it cannot stay stuck forever. */
export async function markStaleMediaImageFailed(
  id: string,
  staleBefore: Date,
  error: string,
): Promise<MediaImageRecord | null> {
  await getMongoConnection();
  const doc = await MediaImageModel.findOneAndUpdate(
    {
      _id: id,
      $or: [
        {
          status: 'processing',
          $or: [{ processingStartedAt: null }, { processingStartedAt: { $lt: staleBefore } }],
        },
        { status: 'uploaded', createdAt: { $lt: staleBefore } },
      ],
    },
    {
      $set: {
        status: 'failed',
        error,
        processingStartedAt: null,
        processedAt: new Date(),
      },
    },
    { new: true, runValidators: true },
  ).exec();
  return doc ? toMediaImageRecord(doc as unknown as DocWithId<IMediaImage>) : null;
}

/** Reset a failed or stale image to uploaded so it can be processed again. */
export async function resetMediaImageForRetry(
  id: string,
  staleBefore: Date,
): Promise<MediaImageRecord | null> {
  await getMongoConnection();
  const doc = await MediaImageModel.findOneAndUpdate(
    {
      _id: id,
      $or: [
        { status: { $in: RETRYABLE_STATUSES } },
        {
          status: 'processing',
          $or: [
            { processingStartedAt: null },
            { processingStartedAt: { $lt: staleBefore } },
          ],
        },
      ],
    },
    {
      $set: {
        status: 'uploaded',
        error: null,
        variants: [],
        processingStartedAt: null,
        processedAt: null,
      },
    },
    { new: true, runValidators: true },
  ).exec();
  return doc ? toMediaImageRecord(doc as unknown as DocWithId<IMediaImage>) : null;
}
