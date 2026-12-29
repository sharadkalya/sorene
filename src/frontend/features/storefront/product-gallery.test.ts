import { describe, expect, it } from 'vitest';
import type { ImageAsset } from '@/common/media';
import { buildProductLightboxSlides } from './product-gallery';

function asset(overrides: Partial<ImageAsset> = {}): ImageAsset {
  return {
    id: 'img1',
    originalKey: 'catalog/k.jpg',
    originalUrl: 'https://cdn.example.com/catalog/k.jpg',
    originalWidth: 3000,
    originalHeight: 2000,
    originalFormat: 'jpeg',
    originalSize: 2048,
    status: 'ready',
    error: null,
    variants: [
      {
        key: 'catalog/k-2000.webp',
        url: 'https://cdn.example.com/catalog/k-2000.webp',
        width: 2000,
        height: 1333,
        format: 'webp',
        size: 900,
      },
      {
        key: 'catalog/k-320.webp',
        url: 'https://cdn.example.com/catalog/k-320.webp',
        width: 320,
        height: 213,
        format: 'webp',
        size: 200,
      },
      {
        key: 'catalog/k-1200.webp',
        url: 'https://cdn.example.com/catalog/k-1200.webp',
        width: 1200,
        height: 800,
        format: 'webp',
        size: 600,
      },
      {
        key: 'catalog/k-640.webp',
        url: 'https://cdn.example.com/catalog/k-640.webp',
        width: 640,
        height: 427,
        format: 'webp',
        size: 400,
      },
    ],
    ...overrides,
  };
}

describe('buildProductLightboxSlides', () => {
  it('maps generated variants into a responsive srcSet capped at 2000px', () => {
    const slides = buildProductLightboxSlides(
      ['https://cdn.example.com/catalog/k.jpg'],
      [asset()],
      'The Arch Bag',
    );

    expect(slides).toEqual([
      {
        src: 'https://cdn.example.com/catalog/k-2000.webp',
        alt: 'The Arch Bag',
        width: 2000,
        height: 1333,
        thumbnail: 'https://cdn.example.com/catalog/k-320.webp',
        srcSet: [
          {
            src: 'https://cdn.example.com/catalog/k-320.webp',
            width: 320,
            height: 213,
          },
          {
            src: 'https://cdn.example.com/catalog/k-640.webp',
            width: 640,
            height: 427,
          },
          {
            src: 'https://cdn.example.com/catalog/k-1200.webp',
            width: 1200,
            height: 800,
          },
          {
            src: 'https://cdn.example.com/catalog/k-2000.webp',
            width: 2000,
            height: 1333,
          },
        ],
      },
    ]);
  });

  it('ignores variants above the 2000px lightbox cap', () => {
    const slides = buildProductLightboxSlides(
      ['https://cdn.example.com/catalog/k.jpg'],
      [
        asset({
          variants: [
            {
              key: 'catalog/k-320.webp',
              url: 'https://cdn.example.com/catalog/k-320.webp',
              width: 320,
              height: 213,
              format: 'webp',
              size: 200,
            },
            {
              key: 'catalog/k-4000.webp',
              url: 'https://cdn.example.com/catalog/k-4000.webp',
              width: 4000,
              height: 2667,
              format: 'webp',
              size: 1200,
            },
          ],
        }),
      ],
      'The Arch Bag',
    );

    expect(slides[0]).toMatchObject({
      src: 'https://cdn.example.com/catalog/k-320.webp',
      width: 320,
      height: 213,
      srcSet: [
        { src: 'https://cdn.example.com/catalog/k-320.webp', width: 320, height: 213 },
      ],
    });
  });

  it('falls back to the original image when variants are unavailable', () => {
    const legacy = buildProductLightboxSlides(
      ['https://cdn.example.com/legacy.jpg'],
      undefined,
      'Legacy Bag',
    );
    expect(legacy).toEqual([{ src: 'https://cdn.example.com/legacy.jpg', alt: 'Legacy Bag' }]);

    const failedAsset = asset({ variants: [], status: 'failed', error: 'Corrupted.' });
    const fallback = buildProductLightboxSlides(
      [failedAsset.originalUrl],
      [failedAsset],
      'Failed Bag',
    );
    expect(fallback).toEqual([
      {
        src: failedAsset.originalUrl,
        alt: 'Failed Bag',
        width: 3000,
        height: 2000,
      },
    ]);
  });

  it('builds one slide per gallery image preserving order', () => {
    const slides = buildProductLightboxSlides(
      ['https://cdn.example.com/catalog/first.jpg', 'https://cdn.example.com/catalog/second.jpg'],
      [asset({ originalUrl: 'https://cdn.example.com/catalog/second.jpg', variants: [] })],
      'Gallery Bag',
    );

    expect(slides.map((slide) => slide.src)).toEqual([
      'https://cdn.example.com/catalog/first.jpg',
      'https://cdn.example.com/catalog/second.jpg',
    ]);
    expect(slides.every((slide) => slide.alt === 'Gallery Bag')).toBe(true);
  });
});
