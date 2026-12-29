import type { ImageAsset } from '@/common/media';

export const IMAGE_PROCESSING_STALE_MS = 5 * 60 * 1000;
export const IMAGE_PROCESSING_STALE_ERROR = 'Image processing timed out. Retry to try again.';

export interface MediaImageRecord extends ImageAsset {
  originalContentType: string;
  attempts: number;
  processingStartedAt: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
