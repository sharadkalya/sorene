/** Maximum size for a single uploaded image (10MB). */
export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024;

/** Maximum number of images accepted in one admin upload batch. */
export const MAX_IMAGE_UPLOAD_FILES = 12;

/** Processing states for an uploaded image asset. */
export const IMAGE_PROCESSING_STATUSES = ['uploaded', 'processing', 'ready', 'failed'] as const;
export type ImageProcessingStatus = (typeof IMAGE_PROCESSING_STATUSES)[number];

/** Default WebP variant widths generated for raster images. */
export const IMAGE_VARIANT_WIDTHS = [320, 640, 1200, 2000] as const;

/** Default WebP quality for generated variants. */
export const DEFAULT_IMAGE_WEBP_QUALITY = 85;

export interface ImageVariant {
  key: string;
  url: string;
  width: number;
  height: number;
  format: string;
  size: number;
}

export interface ImageAsset {
  id: string;
  originalKey: string;
  originalUrl: string;
  originalWidth: number | null;
  originalHeight: number | null;
  originalFormat: string | null;
  originalSize: number;
  variants: ImageVariant[];
  /** Tiny inline data-URI preview shown while the full image loads. */
  placeholder?: string | null;
  status: ImageProcessingStatus;
  error: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export function isImageProcessingStatus(value: unknown): value is ImageProcessingStatus {
  return (
    typeof value === 'string' &&
    (IMAGE_PROCESSING_STATUSES as readonly string[]).includes(value)
  );
}

export function findImageAssetByUrl(
  assets: readonly ImageAsset[] | null | undefined,
  url: string | null | undefined,
): ImageAsset | null {
  if (!assets || !url) return null;
  return assets.find((asset) => asset.originalUrl === url) ?? null;
}

/** Largest available variant, optionally capped to a maximum width. */
export function getLargestImageVariant(
  asset: ImageAsset | null | undefined,
  maxWidth: number = Infinity,
): ImageVariant | null {
  if (!asset || asset.variants.length === 0) return null;
  const ascending = [...asset.variants].sort((a, b) => a.width - b.width);
  const within = ascending.filter((variant) => variant.width <= maxWidth);
  return within[within.length - 1] ?? ascending[ascending.length - 1] ?? null;
}
