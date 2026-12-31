import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { ImageProcessingError, processImageBuffer } from './image-processor';

async function makeImage(options: {
  width: number;
  height: number;
  format?: 'jpeg' | 'png';
  orientation?: number;
}): Promise<Buffer> {
  let pipeline = sharp({
    create: {
      width: options.width,
      height: options.height,
      channels: 3,
      background: { r: 180, g: 120, b: 80 },
    },
  });
  pipeline = options.format === 'png' ? pipeline.png() : pipeline.jpeg();
  if (options.orientation) {
    pipeline = pipeline.withMetadata({ orientation: options.orientation });
  }
  return pipeline.toBuffer();
}

describe('processImageBuffer', () => {
  it('generates webp variants at the configured widths without upscaling', async () => {
    const input = await makeImage({ width: 2400, height: 1600, format: 'jpeg' });

    const result = await processImageBuffer(input, { expectedContentType: 'image/jpeg' });

    expect(result.original).toEqual({
      width: 2400,
      height: 1600,
      format: 'jpeg',
      size: input.length,
    });
    expect(result.variants.map((variant) => variant.width)).toEqual([320, 640, 1200, 2000]);
    expect(result.placeholder.startsWith('data:image/webp;base64,')).toBe(true);
    const placeholderMetadata = await sharp(
      Buffer.from(result.placeholder.split(',')[1], 'base64'),
    ).metadata();
    expect(placeholderMetadata.format).toBe('webp');
    expect(placeholderMetadata.width).toBe(24);

    for (const variant of result.variants) {
      expect(variant.format).toBe('webp');
      expect(variant.buffer.length).toBeGreaterThan(0);
      const metadata = await sharp(variant.buffer).metadata();
      expect(metadata.format).toBe('webp');
      expect(metadata.width).toBe(variant.width);
      expect(metadata.height).toBe(variant.height);
      expect(metadata.exif).toBeUndefined();
      expect(Math.abs(variant.height - (variant.width * 1600) / 2400)).toBeLessThanOrEqual(1);
    }
  });

  it('supports configurable widths and WebP quality', async () => {
    const input = await makeImage({ width: 1200, height: 800, format: 'png' });

    const low = await processImageBuffer(input, { widths: [200, 900], quality: 30 });
    const high = await processImageBuffer(input, { widths: [200, 900], quality: 95 });

    expect(low.variants.map((variant) => variant.width)).toEqual([200, 900]);
    const lowLarge = low.variants[1];
    const highLarge = high.variants[1];
    expect(lowLarge.width).toBe(highLarge.width);
    expect(lowLarge.buffer.equals(highLarge.buffer)).toBe(false);
  });

  it('never upscales images smaller than a requested width', async () => {
    const input = await makeImage({ width: 500, height: 400 });
    const result = await processImageBuffer(input);
    expect(result.variants.map((variant) => variant.width)).toEqual([320]);
    expect(result.variants[0].height).toBe(256);

    const tiny = await processImageBuffer(await makeImage({ width: 200, height: 100 }));
    expect(tiny.variants).toEqual([]);
    expect(tiny.original.width).toBe(200);
    expect(tiny.original.height).toBe(100);
  });

  it('applies EXIF orientation and strips metadata from variants', async () => {
    const input = await makeImage({ width: 800, height: 400, orientation: 6 });

    const result = await processImageBuffer(input, { expectedContentType: 'image/jpeg' });

    expect(result.original.width).toBe(400);
    expect(result.original.height).toBe(800);
    expect(result.variants.map((variant) => variant.width)).toEqual([320]);
    expect(result.variants[0].width).toBe(320);
    expect(result.variants[0].height).toBe(640);
    const metadata = await sharp(result.variants[0].buffer).metadata();
    expect(metadata.orientation).toBeUndefined();
    expect(metadata.exif).toBeUndefined();
  });

  it('supports AVIF originals', async () => {
    const input = await sharp({
      create: {
        width: 640,
        height: 400,
        channels: 3,
        background: { r: 20, g: 100, b: 180 },
      },
    })
      .avif()
      .toBuffer();

    const result = await processImageBuffer(input, { expectedContentType: 'image/avif' });

    expect(result.original.format).toBe('avif');
    expect(result.variants.map((variant) => variant.width)).toEqual([320, 640]);
    expect(result.variants[0].format).toBe('webp');
  });

  it('rejects corrupted and unsupported images', async () => {
    await expect(processImageBuffer(Buffer.from('not an image'))).rejects.toBeInstanceOf(
      ImageProcessingError,
    );

    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="red"/></svg>',
    );
    await expect(processImageBuffer(svg, { expectedContentType: 'image/svg+xml' })).rejects.toThrow(
      'Unsupported image format.',
    );
  });

  it('validates MIME type, size and dimensions', async () => {
    const input = await makeImage({ width: 300, height: 200 });

    await expect(
      processImageBuffer(input, { expectedContentType: 'image/png' }),
    ).rejects.toThrow('Image content does not match its declared type.');

    await expect(
      processImageBuffer(input, { expectedContentType: 'image/jpeg', maxBytes: 10 }),
    ).rejects.toThrow('Image file is too large.');
    await expect(
      processImageBuffer(Buffer.alloc(0), { expectedContentType: 'image/jpeg' }),
    ).rejects.toThrow('Image file is empty.');
    await expect(
      processImageBuffer(input, { expectedContentType: 'image/jpeg', maxDimension: 100 }),
    ).rejects.toThrow('Image dimensions are too large.');
  });

  it('rejects invalid quality and variant width configuration', async () => {
    const input = await makeImage({ width: 300, height: 200 });
    await expect(processImageBuffer(input, { quality: 0 })).rejects.toThrow(
      'Invalid WebP quality setting.',
    );
    await expect(processImageBuffer(input, { widths: [] })).rejects.toThrow(
      'Invalid variant widths.',
    );
    await expect(processImageBuffer(input, { widths: [0] })).rejects.toThrow(
      'Invalid variant widths.',
    );
  });
});
