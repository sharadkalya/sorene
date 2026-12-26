// @vitest-environment jsdom
import type { ReactNode } from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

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

vi.mock('@/frontend/store/hooks', () => ({
  useAppDispatch: () => vi.fn(),
}));

vi.mock('@/frontend/features/wishlist/useWishlistToggle', () => ({
  useWishlistToggle: () => ({ wishlisted: false, toggle: vi.fn(), busy: false }),
}));

import ProductCard, { type StorefrontProduct } from './ProductCard';

const product: StorefrontProduct = {
  id: 'p1',
  name: 'The Arch Bag',
  slug: 'the-arch-bag',
  price: 240,
  compareAtPrice: null,
  images: [
    'https://example.com/1.jpg',
    'https://example.com/2.jpg',
    'https://example.com/3.jpg',
  ],
};

function renderedImageSources(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll('img')).map((image) => image.getAttribute('src') ?? '');
}

afterEach(cleanup);

describe('ProductCard', () => {
  it('uses the second image as the hover image when none is set', () => {
    const { container } = render(<ProductCard product={product} />);

    expect(renderedImageSources(container)).toEqual([
      'https://example.com/1.jpg',
      'https://example.com/2.jpg',
    ]);
    const hoverImage = container.querySelectorAll('img')[1];
    expect(hoverImage.className).toContain('opacity-0');
    expect(hoverImage.className).toContain('group-hover:opacity-100');
  });

  it('prefers the admin-selected hover image', () => {
    const { container } = render(
      <ProductCard product={{ ...product, hoverImage: 'https://example.com/3.jpg' }} />,
    );

    expect(renderedImageSources(container)).toEqual([
      'https://example.com/1.jpg',
      'https://example.com/3.jpg',
    ]);
  });

  it('falls back to the second image when the selected image is no longer available', () => {
    const { container } = render(
      <ProductCard product={{ ...product, hoverImage: 'https://example.com/missing.jpg' }} />,
    );

    expect(renderedImageSources(container)).toEqual([
      'https://example.com/1.jpg',
      'https://example.com/2.jpg',
    ]);
  });

  it('renders no hover image when there is only one image', () => {
    const { container } = render(
      <ProductCard
        product={{
          ...product,
          images: ['https://example.com/1.jpg'],
          hoverImage: 'https://example.com/1.jpg',
        }}
      />,
    );

    expect(renderedImageSources(container)).toEqual(['https://example.com/1.jpg']);
  });
});
