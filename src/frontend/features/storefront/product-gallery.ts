import type { Slide } from 'yet-another-react-lightbox';
import { findImageAssetByUrl, type ImageAsset, type ImageVariant } from '@/common/media';

export const LIGHTBOX_MAX_IMAGE_WIDTH = 2000;

export type ProductLightboxSlide = Slide & {
  thumbnail?: string;
};

function selectVariants(asset: ImageAsset | null): ImageVariant[] {
  if (!asset) return [];
  return asset.variants
    .filter(
      (variant) =>
        variant.width > 0 &&
        variant.height > 0 &&
        Boolean(variant.url) &&
        variant.width <= LIGHTBOX_MAX_IMAGE_WIDTH,
    )
    .sort((a, b) => a.width - b.width);
}

function selectThumbnailUrl(variants: ImageVariant[]): string | undefined {
  if (variants.length === 0) return undefined;
  return (variants.find((variant) => variant.width >= 320) ?? variants[variants.length - 1]).url;
}

/**
 * Build lightbox slides from product image assets. Variants are exposed through
 * srcSet so the Zoom plugin can load higher resolutions only when needed.
 */
export function buildProductLightboxSlides(
  images: readonly string[],
  imageAssets: readonly ImageAsset[] | undefined,
  alt: string,
): ProductLightboxSlide[] {
  return images.map((src) => {
    const asset = findImageAssetByUrl(imageAssets, src);
    const variants = selectVariants(asset);

    if (variants.length === 0) {
      return {
        src,
        alt,
        ...(asset?.originalWidth && asset.originalHeight
          ? { width: asset.originalWidth, height: asset.originalHeight }
          : {}),
      };
    }

    const highest = variants[variants.length - 1];
    return {
      src: highest.url,
      alt,
      width: highest.width,
      height: highest.height,
      srcSet: variants.map((variant) => ({
        src: variant.url,
        width: variant.width,
        height: variant.height,
      })),
      thumbnail: selectThumbnailUrl(variants),
    };
  });
}
