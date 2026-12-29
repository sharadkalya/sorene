import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';
import { getR2BucketName, getR2PublicUrl } from '@/common/env';
import { MAX_IMAGE_UPLOAD_BYTES } from '@/common/media';
import { AppError } from '@/backend/errors';
import { getR2Client } from './r2-client';

export interface StorageHealth {
  ok: boolean;
  bucket?: string;
  key?: string;
  deleted?: boolean;
  latencyMs?: number;
  error?: string;
}

// 1x1 transparent PNG - a minimal valid image for the upload/delete round-trip.
const TEST_IMAGE = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z6v0AAAAASUVORK5CYII=',
  'base64',
);

export interface UploadedImage {
  key: string;
  url: string;
}

export const MAX_IMAGE_BYTES = MAX_IMAGE_UPLOAD_BYTES;

export const PRESIGNED_UPLOAD_EXPIRES_SECONDS = 300;

const STORAGE_OPERATION_TIMEOUT_MS = 30_000;

const IMAGE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
};

/** True when the content type is an image format we accept and store. */
export function isSupportedImageType(contentType: string): boolean {
  return Boolean(IMAGE_EXTENSIONS[contentType]);
}

function imageExtensionFor(contentType: string): string {
  const extension = IMAGE_EXTENSIONS[contentType];
  if (!extension) {
    throw new AppError('VALIDATION_ERROR', `Unsupported image type: ${contentType || 'unknown'}`);
  }
  return extension;
}

function buildObjectKey(folder: string, extension: string): string {
  return `${folder.replace(/^\/+|\/+$/g, '')}/${randomUUID()}.${extension}`;
}

/** Build the public URL for a stored object key. */
export function buildPublicUrl(key: string): string {
  const base = getR2PublicUrl().replace(/\/+$/, '');
  return `${base}/${key}`;
}

/**
 * Store an image buffer in R2 and return its public URL. Validates content
 * type and size so callers can safely persist the returned URL in the database.
 */
export async function uploadImage(opts: {
  buffer: Buffer;
  contentType: string;
  folder: string;
}): Promise<UploadedImage> {
  const extension = imageExtensionFor(opts.contentType);
  if (opts.buffer.length > MAX_IMAGE_BYTES) {
    throw new AppError('VALIDATION_ERROR', 'Each image must be smaller than 10MB.');
  }

  const key = buildObjectKey(opts.folder, extension);
  const client = getR2Client();

  await client.send(
    new PutObjectCommand({
      Bucket: getR2BucketName(),
      Key: key,
      Body: opts.buffer,
      ContentType: opts.contentType,
    }),
  );

  return { key, url: buildPublicUrl(key) };
}

export interface PresignedImageUpload {
  key: string;
  url: string;
  uploadUrl: string;
}

/**
 * Issue a short-lived presigned PUT URL so the browser can upload an image
 * directly to R2 without sending it through the app server.
 */
export async function createPresignedImageUpload(opts: {
  contentType: string;
  folder: string;
}): Promise<PresignedImageUpload> {
  const extension = imageExtensionFor(opts.contentType);
  const key = buildObjectKey(opts.folder, extension);
  const client = getR2Client();
  const uploadUrl = await getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: getR2BucketName(),
      Key: key,
      ContentType: opts.contentType,
    }),
    { expiresIn: PRESIGNED_UPLOAD_EXPIRES_SECONDS },
  );

  return { key, url: buildPublicUrl(key), uploadUrl };
}

/** Store an object at an explicit, deterministic key (used for image variants). */
export async function putStoredObject(opts: {
  key: string;
  buffer: Buffer;
  contentType: string;
}): Promise<UploadedImage> {
  const client = getR2Client();
  await client.send(
    new PutObjectCommand({
      Bucket: getR2BucketName(),
      Key: opts.key,
      Body: opts.buffer,
      ContentType: opts.contentType,
    }),
    { abortSignal: AbortSignal.timeout(STORAGE_OPERATION_TIMEOUT_MS) },
  );
  return { key: opts.key, url: buildPublicUrl(opts.key) };
}

export interface StoredObjectContent {
  buffer: Buffer;
  contentType: string;
  size: number;
}

/** Download a stored object's bytes, or null when the key does not exist. */
export async function getStoredObject(key: string): Promise<StoredObjectContent | null> {
  try {
    const response = await getR2Client().send(
      new GetObjectCommand({ Bucket: getR2BucketName(), Key: key }),
      { abortSignal: AbortSignal.timeout(STORAGE_OPERATION_TIMEOUT_MS) },
    );
    if (!response.Body) return null;
    const bytes = await response.Body.transformToByteArray();
    const buffer = Buffer.from(bytes);
    return { buffer, contentType: response.ContentType ?? '', size: buffer.length };
  } catch (error) {
    if (isNotFoundError(error)) return null;
    throw error;
  }
}

export interface StoredObjectInfo {
  size: number;
  contentType: string;
}

function isNotFoundError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { name?: string; $metadata?: { httpStatusCode?: number } };
  return (
    candidate.$metadata?.httpStatusCode === 404 ||
    candidate.name === 'NotFound' ||
    candidate.name === 'NoSuchKey'
  );
}

/** Read stored object metadata, or null when the key does not exist. */
export async function getStoredObjectInfo(key: string): Promise<StoredObjectInfo | null> {
  try {
    const response = await getR2Client().send(
      new HeadObjectCommand({ Bucket: getR2BucketName(), Key: key }),
    );
    return {
      size: response.ContentLength ?? 0,
      contentType: response.ContentType ?? '',
    };
  } catch (error) {
    if (isNotFoundError(error)) return null;
    throw error;
  }
}

/** Every object key currently stored in the configured bucket. */
export async function listObjectKeys(): Promise<string[]> {
  const bucket = getR2BucketName();
  const client = getR2Client();
  const keys: string[] = [];
  let continuationToken: string | undefined;

  do {
    const response = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        ContinuationToken: continuationToken,
      }),
    );
    for (const item of response.Contents ?? []) {
      if (item.Key) keys.push(item.Key);
    }
    continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined;
  } while (continuationToken);

  return keys;
}

export interface DeleteObjectKeysResult {
  deleted: number;
  failed: number;
}

const DELETE_BATCH_SIZE = 1000;

/** Delete object keys in batches, counting per-object failures instead of throwing. */
export async function deleteObjectKeys(keys: string[]): Promise<DeleteObjectKeysResult> {
  if (keys.length === 0) return { deleted: 0, failed: 0 };

  const bucket = getR2BucketName();
  const client = getR2Client();
  let deleted = 0;
  let failed = 0;

  for (let index = 0; index < keys.length; index += DELETE_BATCH_SIZE) {
    const batch = keys.slice(index, index + DELETE_BATCH_SIZE);
    try {
      const response = await client.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: { Objects: batch.map((Key) => ({ Key })) },
        }),
      );
      const batchFailed = response.Errors?.length ?? 0;
      failed += batchFailed;
      deleted += batch.length - batchFailed;
    } catch (error) {
      console.error(`Failed to delete ${batch.length} R2 objects:`, error);
      failed += batch.length;
    }
  }

  return { deleted, failed };
}

/**
 * Verify R2 is usable by uploading a tiny object and deleting it again.
 * Never throws for expected failures - it reports them in the result so the
 * status endpoint can return a meaningful body instead of a generic 500.
 */
export async function checkStorageHealth(): Promise<StorageHealth> {
  const started = Date.now();
  const key = `status-checks/${randomUUID()}.png`;

  try {
    const bucket = getR2BucketName();
    const client = getR2Client();

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: TEST_IMAGE,
        ContentType: 'image/png',
      }),
    );
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));

    return { ok: true, bucket, key, deleted: true, latencyMs: Date.now() - started };
  } catch (error) {
    console.error('R2 storage health check failed:', error);
    return {
      ok: false,
      deleted: false,
      latencyMs: Date.now() - started,
      error: error instanceof Error ? error.message : 'Unknown storage error',
    };
  }
}
