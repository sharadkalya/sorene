// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const lightboxState = vi.hoisted(() => ({
  props: null as Record<string, unknown> | null,
}));

vi.mock('yet-another-react-lightbox', () => ({
  default: (props: Record<string, unknown>) => {
    lightboxState.props = props;
    return null;
  },
}));
vi.mock('yet-another-react-lightbox/plugins/zoom', () => ({ default: { name: 'zoom' } }));
vi.mock('yet-another-react-lightbox/plugins/thumbnails', () => ({ default: { name: 'thumbnails' } }));
vi.mock('yet-another-react-lightbox/plugins/fullscreen', () => ({ default: { name: 'fullscreen' } }));

const trackProductGalleryInteraction = vi.hoisted(() => vi.fn());
vi.mock('@/lib/analytics/useAnalytics', () => ({
  useAnalytics: () => ({ trackProductGalleryInteraction }),
}));

import { Gallery } from './Gallery';

const imageUrl = 'https://cdn.example.com/catalog/k.jpg';

const product = {
  id: 'p1',
  name: 'The Arch Bag',
  slug: 'the-arch-bag',
  price: 5000,
  compareAtPrice: null,
  images: [imageUrl],
  imageAssets: [
    {
      id: 'img1',
      originalUrl: imageUrl,
      originalWidth: 2400,
      originalHeight: 1600,
      variants: [
        { url: 'https://cdn.example.com/catalog/k-320.webp', width: 320, height: 213 },
        { url: 'https://cdn.example.com/catalog/k-1200.webp', width: 1200, height: 800 },
        { url: 'https://cdn.example.com/catalog/k-2000.webp', width: 2000, height: 1333 },
      ],
    },
  ],
  status: 'published',
};

beforeEach(() => {
  vi.clearAllMocks();
  lightboxState.props = null;
});

afterEach(() => {
  cleanup();
});

describe('Gallery', () => {
  it('opens the full-view lightbox on click with responsive zoom slides', () => {
    render(<Gallery product={product} frame={{ current: null }} hidden={false} />);

    fireEvent.click(screen.getByRole('img', { name: 'The Arch Bag' }));

    expect(lightboxState.props?.open).toBe(true);
    expect(lightboxState.props?.index).toBe(0);
    expect(lightboxState.props?.slides).toEqual([
      expect.objectContaining({
        src: 'https://cdn.example.com/catalog/k-2000.webp',
        alt: 'The Arch Bag',
        srcSet: [
          { src: 'https://cdn.example.com/catalog/k-320.webp', width: 320, height: 213 },
          { src: 'https://cdn.example.com/catalog/k-1200.webp', width: 1200, height: 800 },
          { src: 'https://cdn.example.com/catalog/k-2000.webp', width: 2000, height: 1333 },
        ],
      }),
    ]);
    expect(lightboxState.props?.zoom).toMatchObject({
      maxZoomPixelRatio: 1,
      doubleClickDelay: 0,
      doubleTapDelay: 0,
    });
    expect(lightboxState.props?.plugins).toEqual([
      { name: 'zoom' },
      { name: 'thumbnails' },
      { name: 'fullscreen' },
    ]);
    expect(trackProductGalleryInteraction).toHaveBeenCalledWith({
      item_id: 'the-arch-bag',
      item_name: 'The Arch Bag',
      action: 'open',
      image_index: 0,
      image_count: 1,
    });
  });
});
