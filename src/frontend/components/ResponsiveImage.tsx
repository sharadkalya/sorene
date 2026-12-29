import type { CSSProperties, ImgHTMLAttributes } from 'react';
import type { ImageAsset, ImageProcessingStatus, ImageVariant } from '@/common/media';

export interface ResponsiveImageRecord {
  originalUrl?: string;
  url?: string;
  variants?: readonly ImageVariant[];
  status?: ImageProcessingStatus;
  originalWidth?: number | null;
  originalHeight?: number | null;
  error?: string | null;
}

export type ResponsiveImageSource = string | ImageAsset | ResponsiveImageRecord;

export interface ResponsiveImageProps
  extends Omit<
    ImgHTMLAttributes<HTMLImageElement>,
    'src' | 'srcSet' | 'sizes' | 'loading' | 'width' | 'height' | 'fetchPriority'
  > {
  image: ResponsiveImageSource | null | undefined;
  alt: string;
  sizes?: string;
  loading?: 'eager' | 'lazy';
  priority?: boolean;
  width?: number;
  height?: number;
  aspectRatio?: number | string;
  fetchPriority?: 'high' | 'low' | 'auto';
}

export interface ResolvedResponsiveImage {
  src: string;
  srcSet?: string;
  width?: number;
  height?: number;
}

/** Resolve variant srcSet and an optimized fallback src, or the original for legacy/unprocessed images. */
export function resolveResponsiveImageSource(
  image: ResponsiveImageSource | null | undefined,
): ResolvedResponsiveImage {
  if (!image) return { src: '' };
  if (typeof image === 'string') return { src: image };

  const originalUrl =
    image.originalUrl ?? ('url' in image && typeof image.url === 'string' ? image.url : '');
  const width = image.originalWidth ?? undefined;
  const height = image.originalHeight ?? undefined;
  const variants = [...(image.variants ?? [])]
    .filter((variant) => Boolean(variant.url) && variant.width > 0)
    .sort((a, b) => a.width - b.width);

  if (variants.length === 0) {
    return { src: originalUrl, width, height };
  }

  const fallback = variants.find((variant) => variant.width >= 640) ?? variants[variants.length - 1];
  return {
    src: fallback.url,
    srcSet: variants.map((variant) => `${variant.url} ${variant.width}w`).join(', '),
    width,
    height,
  };
}

/** Responsive img using stored WebP variants with a fallback for legacy or unprocessed images. */
export default function ResponsiveImage({
  image,
  alt,
  sizes = '100vw',
  loading = 'lazy',
  priority = false,
  width,
  height,
  aspectRatio,
  fetchPriority,
  decoding = 'async',
  style,
  ...rest
}: ResponsiveImageProps) {
  const resolved = resolveResponsiveImageSource(image);
  const resolvedWidth = width ?? resolved.width;
  const resolvedHeight = height ?? resolved.height;
  const mergedStyle: CSSProperties | undefined =
    aspectRatio !== undefined
      ? { ...style, aspectRatio: String(aspectRatio) }
      : style;

  return (
    <img
      {...rest}
      src={resolved.src}
      srcSet={resolved.srcSet}
      sizes={resolved.srcSet ? sizes : undefined}
      alt={alt}
      width={resolvedWidth}
      height={resolvedHeight}
      style={mergedStyle}
      loading={priority ? 'eager' : loading}
      fetchPriority={priority ? 'high' : fetchPriority}
      decoding={decoding}
    />
  );
}
