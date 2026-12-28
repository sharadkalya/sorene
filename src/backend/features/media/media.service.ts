import { AppError } from '@/backend/errors';
import {
  buildPublicUrl,
  createPresignedImageUpload,
  getStoredObjectInfo,
  isSupportedImageType,
  MAX_IMAGE_BYTES,
} from '@/backend/integrations/storage/r2-storage';
import {
  confirmUploadSchema,
  formatIssues,
  presignUploadSchema,
} from './media.validation';

export const CATALOG_IMAGE_FOLDER = 'catalog';

const CATALOG_KEY_PATTERN =
  /^catalog\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|avif|gif|svg)$/;

export interface PresignedMediaUpload {
  key: string;
  url: string;
  uploadUrl: string;
}

export interface ConfirmedMediaUpload {
  key: string;
  url: string;
  size: number;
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
 * allowed type and size limits before returning their public URLs.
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
      return { key, url: buildPublicUrl(key), size: info.size };
    }),
  );

  return confirmed;
}
