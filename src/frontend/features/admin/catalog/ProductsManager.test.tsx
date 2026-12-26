// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  createProduct: vi.fn(),
  deleteProduct: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}));

vi.mock('./api', () => ({
  createProduct: mocks.createProduct,
  deleteProduct: mocks.deleteProduct,
}));

import ProductsManager from './ProductsManager';

const category = {
  id: 'c1',
  name: 'Tote Bags',
  slug: 'tote-bags',
  description: '',
  imageUrl: '',
  isActive: true,
  createdAt: '',
  updatedAt: '',
};

const collection = {
  id: 'col1',
  name: 'Summer',
  slug: 'summer',
  description: '',
  imageUrl: '',
  isActive: true,
  createdAt: '',
  updatedAt: '',
};

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe('ProductsManager', () => {
  it('creates a product from the basic modal and opens its edit page', async () => {
    mocks.createProduct.mockResolvedValue({ id: 'p1' });
    render(
      <ProductsManager
        initialProducts={[]}
        categories={[category]}
        collections={[collection]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '+ Add Product' }));
    fireEvent.change(screen.getByPlaceholderText('Product name'), {
      target: { value: 'The Arch Bag' },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Tote Bags' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Summer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create & Continue' }));

    await waitFor(() => expect(mocks.createProduct).toHaveBeenCalledTimes(1));
    expect(mocks.createProduct).toHaveBeenCalledWith({
      name: 'The Arch Bag',
      categories: ['c1'],
      collections: ['col1'],
    });
    expect(mocks.push).toHaveBeenCalledWith('/admin/catalog/products/p1');
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it('requires a product name', async () => {
    render(
      <ProductsManager
        initialProducts={[]}
        categories={[category]}
        collections={[collection]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '+ Add Product' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create & Continue' }));

    expect(await screen.findByText('Product name is required.')).toBeTruthy();
    expect(mocks.createProduct).not.toHaveBeenCalled();
  });
});
