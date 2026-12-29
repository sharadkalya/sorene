// @vitest-environment jsdom
import type { ReactNode } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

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



vi.mock('@/frontend/store/hooks', () => ({
  useAppDispatch: () => vi.fn(),
}));

vi.mock('@/frontend/features/wishlist/useWishlistToggle', () => ({
  useWishlistToggle: () => ({ wishlisted: false, toggle: vi.fn(), busy: false }),
}));

import ProductDetail from './ProductDetail';

const baseProduct = {
  name: 'The Arch Bag',
  slug: 'the-arch-bag',
  description: 'A structured handbag.',
  price: 5000,
  compareAtPrice: 6000,
  images: [],
  categories: [],
  collections: [],
  status: 'published' as const,
};

const relatedProduct = {
  id: 'p2',
  name: 'The Sling Bag',
  slug: 'the-sling-bag',
  price: 2400,
  compareAtPrice: null,
  images: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  lightboxState.props = null;
});

afterEach(() => {
  cleanup();
});

describe('ProductDetail', () => {
  it('renders only populated sections and keeps pricing behaviour', () => {
    render(
      <ProductDetail
        product={{
          ...baseProduct,
          keyFeatures: ['Structured silhouette'],
          specifications: [],
          whatsIncluded: [],
          deliveryInfo: '',
          returnAllowed: false,
          returnPeriodDays: 7,
          exchangeAllowed: false,
          exchangePeriodDays: 7,
          warrantyInfo: '',
          faqs: [],
        }}
        related={[]}
      />,
    );

    expect(screen.getByText('Key features')).toBeTruthy();
    expect(screen.getByText('Structured silhouette')).toBeTruthy();
    expect(screen.queryByText('Specifications')).toBeNull();
    expect(screen.queryByText("What's included")).toBeNull();
    expect(screen.queryByText('FAQs')).toBeNull();
    expect(screen.queryByText('Delivery & policies')).toBeNull();
    expect(screen.queryByText('You may also like')).toBeNull();
    expect(screen.getByText('17% off')).toBeTruthy();
    expect(screen.getByText('₹6,000.00')).toBeTruthy();
    expect(screen.getByText('Shipping timeline: 3-5 working days')).toBeTruthy();
  });

  it('passes responsive image variants to the lightbox and keeps zoom within image resolution', () => {
    const imageUrl = 'https://cdn.example.com/catalog/k.jpg';
    const variants = [
      {
        key: 'catalog/k-320.webp',
        url: 'https://cdn.example.com/catalog/k-320.webp',
        width: 320,
        height: 213,
        format: 'webp',
        size: 200,
      },
      {
        key: 'catalog/k-640.webp',
        url: 'https://cdn.example.com/catalog/k-640.webp',
        width: 640,
        height: 427,
        format: 'webp',
        size: 400,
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
        key: 'catalog/k-2000.webp',
        url: 'https://cdn.example.com/catalog/k-2000.webp',
        width: 2000,
        height: 1333,
        format: 'webp',
        size: 900,
      },
    ];

    render(
      <ProductDetail
        product={{
          ...baseProduct,
          name: 'The Arch Bag',
          images: [imageUrl],
          imageAssets: [
            {
              id: 'img1',
              originalKey: 'catalog/k.jpg',
              originalUrl: imageUrl,
              originalWidth: 2400,
              originalHeight: 1600,
              originalFormat: 'jpeg',
              originalSize: 2048,
              variants,
              status: 'ready',
              error: null,
            },
          ],
        }}
        related={[]}
      />,
    );

    const mainImage = screen.getByRole('img', { name: 'The Arch Bag' });
    expect(mainImage.getAttribute('src')).toBe('https://cdn.example.com/catalog/k-640.webp');
    expect(mainImage.getAttribute('srcset')).toContain(
      'https://cdn.example.com/catalog/k-2000.webp 2000w',
    );
    expect(mainImage.getAttribute('src')).not.toContain('k-2000.webp');

    const slides = lightboxState.props?.slides as Array<Record<string, unknown>>;
    expect(slides).toHaveLength(1);
    expect(slides[0]).toMatchObject({
      src: 'https://cdn.example.com/catalog/k-2000.webp',
      alt: 'The Arch Bag',
      width: 2000,
      height: 1333,
      thumbnail: 'https://cdn.example.com/catalog/k-320.webp',
      srcSet: variants.map((variant) => ({
        src: variant.url,
        width: variant.width,
        height: variant.height,
      })),
    });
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
  });

  it('navigates gallery images with arrow buttons and wraps around', () => {
    render(
      <ProductDetail
        product={{
          ...baseProduct,
          images: [
            'https://cdn.example.com/one.jpg',
            'https://cdn.example.com/two.jpg',
            'https://cdn.example.com/three.jpg',
          ],
        }}
        related={[]}
      />,
    );

    const mainImage = screen.getByRole('img', { name: 'The Arch Bag' });
    expect(mainImage.getAttribute('src')).toBe('https://cdn.example.com/one.jpg');

    fireEvent.click(screen.getByRole('button', { name: 'Next image' }));
    expect(screen.getByRole('img', { name: 'The Arch Bag' }).getAttribute('src')).toBe(
      'https://cdn.example.com/two.jpg',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Previous image' }));
    expect(screen.getByRole('img', { name: 'The Arch Bag' }).getAttribute('src')).toBe(
      'https://cdn.example.com/one.jpg',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Previous image' }));
    expect(screen.getByRole('img', { name: 'The Arch Bag' }).getAttribute('src')).toBe(
      'https://cdn.example.com/three.jpg',
    );
  });

  it('swipes between gallery images without opening the lightbox', () => {
    class FakePointerEvent extends MouseEvent {
      pointerId: number;
      pointerType: string;
      isPrimary: boolean;

      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerId = init.pointerId ?? 0;
        this.pointerType = init.pointerType ?? 'touch';
        this.isPrimary = init.isPrimary ?? true;
      }
    }

    const originalPointerEvent = window.PointerEvent;
    Object.defineProperty(window, 'PointerEvent', {
      value: FakePointerEvent,
      configurable: true,
    });

    render(
      <ProductDetail
        product={{
          ...baseProduct,
          images: [
            'https://cdn.example.com/one.jpg',
            'https://cdn.example.com/two.jpg',
            'https://cdn.example.com/three.jpg',
          ],
        }}
        related={[]}
      />,
    );

    const openButton = screen.getByRole('button', { name: 'Open image viewer' });
    fireEvent.pointerDown(openButton, {
      pointerId: 1,
      pointerType: 'touch',
      isPrimary: true,
      clientX: 200,
      clientY: 100,
    });
    fireEvent.pointerMove(openButton, {
      pointerId: 1,
      pointerType: 'touch',
      isPrimary: true,
      clientX: 120,
      clientY: 102,
    });

    const track = screen.getByRole('img', { name: 'The Arch Bag' }).parentElement
      ?.parentElement as HTMLElement;
    expect(track.className).not.toContain('transition-transform');
    expect(track.style.transform).toContain('-80px');

    fireEvent.pointerUp(openButton, {
      pointerId: 1,
      pointerType: 'touch',
      isPrimary: true,
      clientX: 80,
      clientY: 105,
    });
    fireEvent.click(openButton);

    expect(screen.getByRole('img', { name: 'The Arch Bag' }).getAttribute('src')).toBe(
      'https://cdn.example.com/two.jpg',
    );
    expect(lightboxState.props?.open).toBe(false);
    const settledTrack = screen.getByRole('img', { name: 'The Arch Bag' }).parentElement
      ?.parentElement as HTMLElement;
    expect(settledTrack.className).toContain('transition-transform');
    expect(settledTrack.style.transform).toContain('-100%');

    fireEvent.pointerDown(openButton, {
      pointerId: 2,
      pointerType: 'touch',
      isPrimary: true,
      clientX: 80,
      clientY: 100,
    });
    fireEvent.pointerUp(openButton, {
      pointerId: 2,
      pointerType: 'touch',
      isPrimary: true,
      clientX: 200,
      clientY: 100,
    });

    expect(screen.getByRole('img', { name: 'The Arch Bag' }).getAttribute('src')).toBe(
      'https://cdn.example.com/one.jpg',
    );

    Object.defineProperty(window, 'PointerEvent', {
      value: originalPointerEvent,
      configurable: true,
    });
  });

  it('hides disabled return and exchange options while showing enabled policies', () => {
    render(
      <ProductDetail
        product={{
          ...baseProduct,
          specifications: [{ label: 'Dimensions', value: '30 x 20 cm' }],
          whatsIncluded: ['Dust bag'],
          deliveryInfo: 'Ships in 3 days',
          returnAllowed: true,
          returnPeriodDays: 7,
          exchangeAllowed: false,
          exchangePeriodDays: 10,
          warrantyInfo: '6 month warranty',
          faqs: [{ question: 'Is it leather?', answer: 'Yes.' }],
        }}
        related={[relatedProduct]}
      />,
    );

    expect(screen.getByText('Specifications')).toBeTruthy();
    expect(screen.getByText('Dimensions')).toBeTruthy();
    expect(screen.getByText("What's included")).toBeTruthy();
    expect(screen.getByText('Delivery')).toBeTruthy();
    expect(screen.getByText('Returns')).toBeTruthy();
    expect(screen.getByText('Accepted within 7 days')).toBeTruthy();
    expect(screen.queryByText('Exchanges')).toBeNull();
    expect(screen.queryByText(/Accepted within 10 days/)).toBeNull();
    expect(screen.getByText('Warranty')).toBeTruthy();
    expect(screen.getByText('FAQs')).toBeTruthy();
    expect(screen.getByText('Is it leather?')).toBeTruthy();
    expect(screen.getByText('You may also like')).toBeTruthy();
    expect(screen.getByText('The Sling Bag')).toBeTruthy();
  });
});
