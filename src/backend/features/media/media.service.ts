import { AppError } from '@/backend/errors';
import {
  buildPublicUrl,
  createPresignedImageUpload,
  getStoredObjectInfo,
  isSupportedImageType,
  MAX_IMAGE_BYTES,
  uploadImage,
} from '@/backend/integrations/storage/r2-storage';
import type { ImageAsset } from '@/common/media';
import {
  confirmUploadSchema,
  formatIssues,
  presignUploadSchema,
} from './media.validation';
import * as mediaRepo from './media.repository';
import {
  IMAGE_PROCESSING_STALE_ERROR,
  IMAGE_PROCESSING_STALE_MS,
  type MediaImageRecord,
} from './media.types';

export const CATALOG_IMAGE_FOLDER = 'catalog';

const CATALOG_KEY_PATTERN =
  /^catalog\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|avif|gif|svg)$/;

export interface PresignedMediaUpload {
  key: string;
  url: string;
  uploadUrl: string;
}

export interface ConfirmedMediaUpload extends ImageAsset {
  key: string;
  url: string;
  size: number;
}

function toConfirmedMediaUpload(record: MediaImageRecord): ConfirmedMediaUpload {
  return {
    id: record.id,
    key: record.originalKey,
    url: record.originalUrl,
    size: record.originalSize,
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

function isStaleProcessing(processingStartedAt: string | null, staleBefore: Date): boolean {
  if (!processingStartedAt) return true;
  const startedAt = Date.parse(processingStartedAt);
  return !Number.isFinite(startedAt) || startedAt < staleBefore.getTime();
}

/**
 * Validate declared file metadata and issue one presigned PUT URL per image.
 * The browser uploads the bytes directly to R2; the declared size is checked
 * again against the stored object in `confirmImageUploads`.
 */
export async function presignImageUploads(input: unknown): Promise<PresignedMediaUpload[]> {
  const parsed = presignUploadSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError('VALIDATION_ERROR', formatIssues(parsed.error));
  }

  for (const file of parsed.data.files) {
    if (!isSupportedImageType(file.type)) {
      throw new AppError('VALIDATION_ERROR', `Unsupported image type: ${file.type}`);
    }
  }

  return Promise.all(
    parsed.data.files.map((file) =>
      createPresignedImageUpload({
        contentType: file.type,
        folder: CATALOG_IMAGE_FOLDER,
      }),
    ),
  );
}

/**
 * Verify that keys issued for catalog uploads exist in R2 and respect the
 * allowed type and size limits, then register an uploaded image record for
 * asynchronous variant processing.
 */
export async function confirmImageUploads(input: unknown): Promise<ConfirmedMediaUpload[]> {
  const parsed = confirmUploadSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError('VALIDATION_ERROR', formatIssues(parsed.error));
  }

  for (const key of parsed.data.keys) {
    if (!CATALOG_KEY_PATTERN.test(key)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid image key.');
    }
  }

  const confirmed = await Promise.all(
    parsed.data.keys.map(async (key) => {
      const info = await getStoredObjectInfo(key);
      if (!info) {
        throw new AppError('VALIDATION_ERROR', 'Uploaded image was not found.');
      }
      if (info.size <= 0 || info.size > MAX_IMAGE_BYTES) {
        throw new AppError('VALIDATION_ERROR', 'Each image must be smaller than 10MB.');
      }
      if (!isSupportedImageType(info.contentType)) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Unsupported image type: ${info.contentType || 'unknown'}`,
        );
      }
      const url = buildPublicUrl(key);
      const record = await mediaRepo.upsertUploadedMediaImage({
        originalKey: key,
        originalUrl: url,
        originalSize: info.size,
        originalContentType: info.contentType,
      });
      return toConfirmedMediaUpload(record);
    }),
  );

  return confirmed;
}

/** Server-proxied fallback upload that still registers the image for processing. */
export async function uploadCatalogImageBuffer(input: {
  buffer: Buffer;
  contentType: string;
  folder?: string;
}): Promise<ConfirmedMediaUpload> {
  if (!isSupportedImageType(input.contentType)) {
    throw new AppError(
      'VALIDATION_ERROR',
      `Unsupported image type: ${input.contentType || 'unknown'}`,
    );
  }
  if (input.buffer.length <= 0 || input.buffer.length > MAX_IMAGE_BYTES) {
    throw new AppError('VALIDATION_ERROR', 'Each image must be smaller than 10MB.');
  }

  const uploaded = await uploadImage({
    buffer: input.buffer,
    contentType: input.contentType,
    folder: input.folder ?? CATALOG_IMAGE_FOLDER,
  });
  const record = await mediaRepo.upsertUploadedMediaImage({
    originalKey: uploaded.key,
    originalUrl: uploaded.url,
    originalSize: input.buffer.length,
    originalContentType: input.contentType,
  });
  return toConfirmedMediaUpload(record);
}

export async function getMediaImageAssetById(id: string): Promise<MediaImageRecord> {
  let record = await mediaRepo.getMediaImageById(id);
  if (!record) {
    throw new AppError('NOT_FOUND', 'Image not found.');
  }

  const staleBefore = new Date(Date.now() - IMAGE_PROCESSING_STALE_MS);
  const staleUpload =
    record.status === 'uploaded' && isStaleProcessing(record.createdAt, staleBefore);
  const staleProcessing =
    record.status === 'processing' && isStaleProcessing(record.processingStartedAt, staleBefore);
  if (staleUpload || staleProcessing) {
    const failed = await mediaRepo.markStaleMediaImageFailed(
      record.id,
      staleBefore,
      IMAGE_PROCESSING_STALE_ERROR,
    );
    if (failed) return failed;
    record = (await mediaRepo.getMediaImageById(id)) ?? record;
  }

  return record;
}

/** Reset a failed or stale image so its original can be processed again. */
export async function retryMediaImageProcessing(id: string): Promise<MediaImageRecord> {
  const staleBefore = new Date(Date.now() - IMAGE_PROCESSING_STALE_MS);
  const existing = await mediaRepo.getMediaImageById(id);
  if (!existing) {
    throw new AppError('NOT_FOUND', 'Image not found.');
  }
  if (existing.status === 'ready') {
    return existing;
  }
  if (
    existing.status === 'processing' &&
    !isStaleProcessing(existing.processingStartedAt, staleBefore)
  ) {
    throw new AppError('CONFLICT', 'Image is already processing.');
  }

  const reset = await mediaRepo.resetMediaImageForRetry(id, staleBefore);
  if (reset) return reset;

  const latest = await mediaRepo.getMediaImageById(id);
  if (!latest) {
    throw new AppError('NOT_FOUND', 'Image not found.');
  }
  if (latest.status === 'ready') return latest;
  if (latest.status === 'processing') {
    throw new AppError('CONFLICT', 'Image is already processing.');
  }
  throw new AppError('CONFLICT', 'Image could not be retried.');
}
