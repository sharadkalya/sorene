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
      sort="relevance"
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
    expect(screen.getByRole('option', { name: 'Relevance' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Price: Low to High' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Discount' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Price: High to Low' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Featured' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'New Arrival' })).toBeTruthy();

    fireEvent.change(sort, { target: { value: 'discount' } });
    expect(mocks.push).toHaveBeenCalledWith('/shop?sort=discount');
  });

  it('omits the sort param for relevance', () => {
    renderListing({ sort: 'price-asc' });

    fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'relevance' } });

    expect(mocks.push).toHaveBeenCalledWith('/shop');
  });

  it('opens the filter modal and applies filters to the URL query', () => {
    renderListing();

    fireEvent.click(screen.getByRole('button', { name: /Filters/ }));
    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeTruthy();

    fireEvent.click(screen.getByRole('checkbox', { name: /Tote Bags/ }));
    fireEvent.change(screen.getByLabelText('Minimum price'), { target: { value: '500' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));

    expect(mocks.push).toHaveBeenCalledWith(
      '/shop?category=tote-bags&minPrice=500&maxPrice=100000',
    );
    expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull();
  });

  it('renders active filters as bordered transparent pills that remove on click', () => {
    renderListing({ selectedCategorySlugs: ['tote-bags'], q: 'bag' });

    const categoryPill = screen.getByRole('button', { name: 'Remove Tote Bags filter' });
    expect(categoryPill.className).toContain('rounded-full');
    expect(categoryPill.className).toContain('bg-transparent');
    expect(categoryPill.className).toContain('border-base-300');
    expect(categoryPill.className).toContain('gap-2');
    expect(screen.getByRole('button', { name: 'Remove “bag” filter' })).toBeTruthy();

    fireEvent.click(categoryPill);
    expect(mocks.push).toHaveBeenCalledWith('/shop?q=bag');
  });

  it('uses sliders within the ₹100 through ₹100000 price range', () => {
    renderListing();

    fireEvent.click(screen.getByRole('button', { name: /Filters/ }));
    const minInput = screen.getByLabelText('Minimum price') as HTMLInputElement;
    const maxInput = screen.getByLabelText('Maximum price') as HTMLInputElement;

    expect(minInput.type).toBe('range');
    expect(maxInput.type).toBe('range');
    expect(minInput.min).toBe('100');
    expect(minInput.max).toBe('100000');
    expect(minInput.value).toBe('100');
    expect(maxInput.min).toBe('100');
    expect(maxInput.max).toBe('100000');
    expect(maxInput.value).toBe('100000');

    fireEvent.change(minInput, { target: { value: '90000' } });
    fireEvent.change(maxInput, { target: { value: '40000' } });
    expect(maxInput.value).toBe('90000');

    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
    expect(mocks.push).toHaveBeenCalledWith('/shop?minPrice=90000&maxPrice=90000');
  });
});
