// @vitest-environment jsdom
import type { ReactNode } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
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

vi.mock('yet-another-react-lightbox', () => ({
  default: () => null,
}));

vi.mock('yet-another-react-lightbox/plugins/zoom', () => ({ default: {} }));
vi.mock('yet-another-react-lightbox/plugins/thumbnails', () => ({ default: {} }));
vi.mock('yet-another-react-lightbox/plugins/fullscreen', () => ({ default: {} }));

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
