import sharp from 'sharp';
import {
  DEFAULT_IMAGE_WEBP_QUALITY,
  IMAGE_VARIANT_WIDTHS,
  MAX_IMAGE_UPLOAD_BYTES,
} from '@/common/media';

export const MAX_IMAGE_DIMENSION = 12000;
export const MAX_IMAGE_PIXELS = 50_000_000;
const PLACEHOLDER_WIDTH = 24;
const PLACEHOLDER_QUALITY = 30;

const SUPPORTED_FORMATS: Record<string, string> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  gif: 'image/gif',
};

const CONTENT_TYPE_ALIASES: Record<string, string> = {
  'image/jpg': 'image/jpeg',
};

export class ImageProcessingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImageProcessingError';
  }
}

export interface ImageProcessingOptions {
  expectedContentType?: string;
  widths?: readonly number[];
  quality?: number;
  format?: 'webp';
  maxBytes?: number;
  maxDimension?: number;
  maxPixels?: number;
}

export interface ProcessedImageVariant {
  width: number;
  height: number;
  format: 'webp';
  buffer: Buffer;
}

export interface ProcessedImage {
  original: {
    width: number;
    height: number;
    format: string;
    size: number;
  };
  variants: ProcessedImageVariant[];
  /** Data-URI preview small enough to inline in the page. */
  placeholder: string;
}

export function normalizeImageContentType(value: string): string {
  const normalized = value.split(';')[0]?.trim().toLowerCase() ?? '';
  return CONTENT_TYPE_ALIASES[normalized] ?? normalized;
}

/**
 * Validate image bytes with Sharp, auto-orient, and generate WebP variants at
 * the configured widths without upscaling smaller images.
 */
export async function processImageBuffer(
  input: Buffer,
  options: ImageProcessingOptions = {},
): Promise<ProcessedImage> {
  const maxBytes = options.maxBytes ?? MAX_IMAGE_UPLOAD_BYTES;
  const maxDimension = options.maxDimension ?? MAX_IMAGE_DIMENSION;
  const maxPixels = options.maxPixels ?? MAX_IMAGE_PIXELS;
  const quality = options.quality ?? DEFAULT_IMAGE_WEBP_QUALITY;

  if (!Buffer.isBuffer(input) || input.length === 0) {
    throw new ImageProcessingError('Image file is empty.');
  }
  if (input.length > maxBytes) {
    throw new ImageProcessingError('Image file is too large.');
  }
  if (!Number.isInteger(quality) || quality < 1 || quality > 100) {
    throw new ImageProcessingError('Invalid WebP quality setting.');
  }
  if (options.format && options.format !== 'webp') {
    throw new ImageProcessingError('Unsupported output format.');
  }

  const requestedWidths = [
    ...new Set(options.widths ?? IMAGE_VARIANT_WIDTHS),
  ].sort((a, b) => a - b);
  if (requestedWidths.length === 0 || requestedWidths.some((width) => !Number.isInteger(width) || width <= 0)) {
    throw new ImageProcessingError('Invalid variant widths.');
  }

  let metadata: sharp.Metadata;
  try {
    metadata = await sharp(input, {
      failOn: 'error',
      limitInputPixels: maxPixels,
      animated: false,
    }).metadata();
  } catch {
    throw new ImageProcessingError('Image file is corrupted or could not be read.');
  }

  const rawFormat = (metadata.format ?? '').toLowerCase();
  const format =
    rawFormat === 'heif' && metadata.compression === 'av1' ? 'avif' : rawFormat;
  const actualContentType = SUPPORTED_FORMATS[format];
  if (!actualContentType) {
    throw new ImageProcessingError('Unsupported image format.');
  }

  if (!metadata.width || !metadata.height || metadata.width < 1 || metadata.height < 1) {
    throw new ImageProcessingError('Image dimensions are invalid.');
  }

  const orientation = metadata.orientation ?? 1;
  const swapAxes = orientation >= 5 && orientation <= 8;
  const orientedWidth = swapAxes ? metadata.height : metadata.width;
  const orientedHeight = swapAxes ? metadata.width : metadata.height;

  if (
    orientedWidth > maxDimension ||
    orientedHeight > maxDimension ||
    orientedWidth * orientedHeight > maxPixels
  ) {
    throw new ImageProcessingError('Image dimensions are too large.');
  }

  if (options.expectedContentType) {
    const expectedContentType = normalizeImageContentType(options.expectedContentType);
    if (expectedContentType !== actualContentType) {
      throw new ImageProcessingError('Image content does not match its declared type.');
    }
  }

  const variants: ProcessedImageVariant[] = [];
  for (const width of requestedWidths) {
    if (width > orientedWidth) continue;

    let output: { data: Buffer; info: sharp.OutputInfo };
    try {
      output = await sharp(input, {
        failOn: 'error',
        limitInputPixels: maxPixels,
        animated: false,
      })
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality })
        .toBuffer({ resolveWithObject: true });
    } catch {
      throw new ImageProcessingError('Image file is corrupted or could not be read.');
    }

    if (!output.info.width || !output.info.height) {
      throw new ImageProcessingError('Image dimensions are invalid.');
    }
    if (output.info.width > orientedWidth || output.info.width > width) {
      throw new ImageProcessingError('Image variant failed validation.');
    }

    variants.push({
      width: output.info.width,
      height: output.info.height,
      format: 'webp',
      buffer: output.data,
    });
  }

  let placeholder: string;
  try {
    const preview = await sharp(input, {
      failOn: 'error',
      limitInputPixels: maxPixels,
      animated: false,
    })
      .rotate()
      .resize({ width: PLACEHOLDER_WIDTH, withoutEnlargement: true })
      .webp({ quality: PLACEHOLDER_QUALITY })
      .toBuffer();
    placeholder = `data:image/webp;base64,${preview.toString('base64')}`;
  } catch {
    throw new ImageProcessingError('Image file is corrupted or could not be read.');
  }

  return {
    original: {
      width: orientedWidth,
      height: orientedHeight,
      format,
      size: input.length,
    },
    variants,
    placeholder,
  };
}
