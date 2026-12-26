// @vitest-environment jsdom
import type { ComponentProps, ReactNode } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ProductListing from './ProductListing';
import type { CatalogData } from './ProductListing';

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
}));

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const catalog: CatalogData = {
  products: [],
  categories: [
    { id: 'c1', name: 'Tote Bags', slug: 'tote-bags' },
    { id: 'c2', name: 'Sling Bags', slug: 'sling-bags' },
  ],
  collections: [{ id: 'col1', name: 'Summer', slug: 'summer' }],
  categoryCounts: { c1: 3, c2: 1 },
  collectionCounts: { col1: 2 },
};

function renderListing(overrides: Partial<ComponentProps<typeof ProductListing>> = {}) {
  return render(
    <ProductListing
      catalog={catalog}
      basePath="/shop"
      title="Shop All"
      selectedCategorySlugs={[]}
      selectedCollectionSlugs={[]}
      q=""
      sort="featured"
      minPrice={undefined}
      maxPrice={undefined}
      {...overrides}
    />,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe('ProductListing', () => {
  it('renders the sort dropdown with backend sort options', () => {
    renderListing();

    const sort = screen.getByLabelText('Sort by') as HTMLSelectElement;
    expect(sort).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Price: Low to High' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Discount' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Price: High to Low' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Featured' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'New Arrival' })).toBeTruthy();

    fireEvent.change(sort, { target: { value: 'discount' } });
    expect(mocks.push).toHaveBeenCalledWith('/shop?sort=discount');
  });

  it('opens the filter modal and applies filters to the URL query', () => {
    renderListing();

    fireEvent.click(screen.getByRole('button', { name: /Filters/ }));
    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeTruthy();

    fireEvent.click(screen.getByRole('checkbox', { name: /Tote Bags/ }));
    fireEvent.change(screen.getByLabelText('Minimum price'), { target: { value: '100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));

    expect(mocks.push).toHaveBeenCalledWith('/shop?category=tote-bags&minPrice=100');
    expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull();
  });
});
