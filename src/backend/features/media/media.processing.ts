import { after } from 'next/server';
import { revalidateCatalogCache } from '@/backend/cache';
import { buildPublicUrl, deleteObjectKeys, getStoredObject, putStoredObject } from '@/backend/integrations/storage/r2-storage';
import {
  ImageProcessingError,
  processImageBuffer,
} from '@/backend/integrations/images/image-processor';
import { getImageWebpQuality } from '@/common/env';
import { MAX_IMAGE_UPLOAD_BYTES, type ImageVariant } from '@/common/media';
import {
  claimMediaImageForProcessing,
  getMediaImageByKey,
  markMediaImageFailed,
  markMediaImageReady,
} from './media.repository';
import { IMAGE_PROCESSING_STALE_MS, type MediaImageRecord } from './media.types';

/** Deterministic variant key so retries overwrite in place instead of duplicating objects. */
export function buildImageVariantKey(
  originalKey: string,
  width: number,
  format: 'webp' = 'webp',
): string {
  const base = originalKey.replace(/\.[^./]+$/, '');
  return `${base}-${width}.${format}`;
}

export interface ProcessMediaImageOptions {
  widths?: readonly number[];
  quality?: number;
}

/**
 * Generate and upload optimized variants for one stored original. Claiming the
 * record atomically makes concurrent triggers idempotent; failures are recorded
 * on the image so it never stays stuck in processing.
 */
export async function processMediaImage(
  key: string,
  options: ProcessMediaImageOptions = {},
): Promise<MediaImageRecord | null> {
  const quality = options.quality ?? getImageWebpQuality();
  const staleBefore = new Date(Date.now() - IMAGE_PROCESSING_STALE_MS);
  const claimed = await claimMediaImageForProcessing(key, staleBefore);
  if (!claimed) return getMediaImageByKey(key);

  const uploadedKeys: string[] = [];

  try {
    let stored;
    try {
      stored = await getStoredObject(claimed.originalKey);
    } catch (error) {
      console.error(`Failed to read original image ${claimed.originalKey}:`, error);
      throw new ImageProcessingError('Could not read the original image from storage.');
    }
    if (!stored) {
      throw new ImageProcessingError('Original image was not found in storage.');
    }
    if (stored.buffer.length > MAX_IMAGE_UPLOAD_BYTES) {
      throw new ImageProcessingError('Image file is too large.');
    }

    const processed = await processImageBuffer(stored.buffer, {
      expectedContentType: stored.contentType || claimed.originalContentType,
      widths: options.widths,
      quality,
    });

    const variants: ImageVariant[] = [];
    for (const variant of processed.variants) {
      const variantKey = buildImageVariantKey(claimed.originalKey, variant.width);
      try {
        await putStoredObject({
          key: variantKey,
          buffer: variant.buffer,
          contentType: 'image/webp',
        });
      } catch (error) {
        console.error(`Failed to store image variant ${variantKey}:`, error);
        throw new ImageProcessingError('Could not store optimized image variants.');
      }
      uploadedKeys.push(variantKey);
      variants.push({
        key: variantKey,
        url: buildPublicUrl(variantKey),
        width: variant.width,
        height: variant.height,
        format: variant.format,
        size: variant.buffer.length,
      });
    }

    const ready = await markMediaImageReady(claimed.id, {
      originalWidth: processed.original.width,
      originalHeight: processed.original.height,
      originalFormat: processed.original.format,
      originalSize: processed.original.size,
      variants,
      placeholder: processed.placeholder,
    });
    if (ready) {
      revalidateCatalogCache();
      return ready;
    }
    return getMediaImageByKey(key);
  } catch (error) {
    if (uploadedKeys.length > 0) {
      try {
        await deleteObjectKeys(uploadedKeys);
      } catch (cleanupError) {
        console.error('Failed to clean up partial image variants:', cleanupError);
      }
    }

    const message =
      error instanceof ImageProcessingError
        ? error.message
        : 'Image processing failed. Please try again.';
    console.error(
      `Media image processing failed for ${claimed.originalKey}:`,
      error instanceof Error ? error.message : error,
    );

    try {
      const failed = await markMediaImageFailed(claimed.id, message);
      if (failed) return failed;
    } catch (markError) {
      console.error('Failed to record image processing failure:', markError);
    }
    return getMediaImageByKey(key);
  }
}

/** Process uploaded images after the response is sent without blocking the upload request. */
export function scheduleMediaImageProcessing(keys: readonly string[]): void {
  const uniqueKeys = [...new Set(keys.filter(Boolean))];
  if (uniqueKeys.length === 0) return;

  after(async () => {
    for (const key of uniqueKeys) {
      try {
        await processMediaImage(key);
      } catch (error) {
        console.error(`Media image processing task failed for ${key}:`, error);
      }
    }
  });
}
