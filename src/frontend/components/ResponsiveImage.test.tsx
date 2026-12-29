// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ImageAsset } from '@/common/media';
import ResponsiveImage, { resolveResponsiveImageSource } from './ResponsiveImage';

const asset: ImageAsset = {
  id: 'img1',
  originalKey: 'catalog/k.jpg',
  originalUrl: 'https://cdn.example.com/catalog/k.jpg',
  originalWidth: 1600,
  originalHeight: 1200,
  originalFormat: 'jpeg',
  originalSize: 2048,
  variants: [
    {
      key: 'catalog/k-320.webp',
      url: 'https://cdn.example.com/catalog/k-320.webp',
      width: 320,
      height: 240,
      format: 'webp',
      size: 300,
    },
    {
      key: 'catalog/k-640.webp',
      url: 'https://cdn.example.com/catalog/k-640.webp',
      width: 640,
      height: 480,
      format: 'webp',
      size: 500,
    },
    {
      key: 'catalog/k-1200.webp',
      url: 'https://cdn.example.com/catalog/k-1200.webp',
      width: 1200,
      height: 900,
      format: 'webp',
      size: 900,
    },
  ],
  status: 'ready',
  error: null,
};

afterEach(cleanup);

describe('ResponsiveImage', () => {
  it('uses WebP variants for srcSet and an optimized fallback src', () => {
    render(
      <ResponsiveImage
        image={asset}
        alt="The Arch Bag"
        sizes="(min-width: 768px) 50vw, 100vw"
        className="object-cover"
      />,
    );

    const image = screen.getByRole('img', { name: 'The Arch Bag' });
    expect(image.getAttribute('src')).toBe('https://cdn.example.com/catalog/k-640.webp');
    expect(image.getAttribute('srcset')).toBe(
      'https://cdn.example.com/catalog/k-320.webp 320w, ' +
        'https://cdn.example.com/catalog/k-640.webp 640w, ' +
        'https://cdn.example.com/catalog/k-1200.webp 1200w',
    );
    expect(image.getAttribute('sizes')).toBe('(min-width: 768px) 50vw, 100vw');
    expect(image.getAttribute('width')).toBe('1600');
    expect(image.getAttribute('height')).toBe('1200');
    expect(image.getAttribute('loading')).toBe('lazy');
    expect(image.getAttribute('decoding')).toBe('async');
    expect(image.className).toContain('object-cover');
  });

  it('supports priority loading, explicit dimensions and aspect ratio', () => {
    render(
      <ResponsiveImage
        image={asset}
        alt="Hero"
        sizes="100vw"
        priority
        width={800}
        height={600}
        aspectRatio="4 / 3"
        className="w-full"
      />,
    );

    const image = screen.getByRole('img', { name: 'Hero' });
    expect(image.getAttribute('loading')).toBe('eager');
    expect(image.getAttribute('fetchpriority')).toBe('high');
    expect(image.getAttribute('width')).toBe('800');
    expect(image.getAttribute('height')).toBe('600');
    expect(image.style.aspectRatio).toBe('4 / 3');
  });

  it('falls back to the original url for legacy, processing and failed images', () => {
    const { rerender } = render(
      <ResponsiveImage image="https://cdn.example.com/legacy.jpg" alt="Legacy" />,
    );
    let image = screen.getByRole('img', { name: 'Legacy' });
    expect(image.getAttribute('src')).toBe('https://cdn.example.com/legacy.jpg');
    expect(image.hasAttribute('srcset')).toBe(false);
    expect(image.hasAttribute('sizes')).toBe(false);

    rerender(
      <ResponsiveImage
        image={{ ...asset, variants: [], status: 'processing' }}
        alt="Processing"
      />,
    );
    image = screen.getByRole('img', { name: 'Processing' });
    expect(image.getAttribute('src')).toBe('https://cdn.example.com/catalog/k.jpg');
    expect(image.hasAttribute('srcset')).toBe(false);

    rerender(
      <ResponsiveImage
        image={{ ...asset, variants: [], status: 'failed', error: 'Corrupted.' }}
        alt="Failed"
      />,
    );
    image = screen.getByRole('img', { name: 'Failed' });
    expect(image.getAttribute('src')).toBe('https://cdn.example.com/catalog/k.jpg');
  });

  it('resolves a fallback from small variant sets without downloading the original', () => {
    const resolved = resolveResponsiveImageSource({
      ...asset,
      variants: [asset.variants[0]],
    });
    expect(resolved.src).toBe('https://cdn.example.com/catalog/k-320.webp');
    expect(resolved.srcSet).toBe('https://cdn.example.com/catalog/k-320.webp 320w');
    expect(resolveResponsiveImageSource(null)).toEqual({ src: '' });
  });
});
