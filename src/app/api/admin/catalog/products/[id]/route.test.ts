import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/auth/requireAdmin', () => ({
  requireAdminApi: vi.fn(),
}));

vi.mock('@/backend/cache', () => ({
  revalidateCatalogCache: vi.fn(),
}));

vi.mock('@/backend/features/catalog/catalog.service', () => ({
  updateProduct: vi.fn(),
  deleteProduct: vi.fn(),
}));

import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { revalidateCatalogCache } from '@/backend/cache';
import { deleteProduct, updateProduct } from '@/backend/features/catalog/catalog.service';
import { DELETE, PATCH } from './route';

const requireAdminMock = vi.mocked(requireAdminApi);
const revalidateMock = vi.mocked(revalidateCatalogCache);
const updateMock = vi.mocked(updateProduct);
const deleteMock = vi.mocked(deleteProduct);

const product = { id: 'p1', slug: 'the-arch-bag' };

beforeEach(() => {
  vi.clearAllMocks();
  requireAdminMock.mockResolvedValue(null);
});

describe('PATCH /api/admin/catalog/products/[id]', () => {
  it('updates the product and invalidates the catalog cache', async () => {
    updateMock.mockResolvedValue(product as never);
    const request = new NextRequest('http://localhost/api/admin/catalog/products/p1', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ featured: true }),
    });

    const response = await PATCH(request, { params: Promise.resolve({ id: 'p1' }) });

    expect(response.status).toBe(200);
    expect(updateMock).toHaveBeenCalledWith('p1', { featured: true });
    expect(revalidateMock).toHaveBeenCalledOnce();
  });
});

describe('DELETE /api/admin/catalog/products/[id]', () => {
  it('deletes the product and invalidates the catalog cache', async () => {
    deleteMock.mockResolvedValue(undefined);
    const request = new NextRequest('http://localhost/api/admin/catalog/products/p1', {
      method: 'DELETE',
    });

    const response = await DELETE(request, { params: Promise.resolve({ id: 'p1' }) });

    expect(response.status).toBe(200);
    expect(deleteMock).toHaveBeenCalledWith('p1');
    expect(revalidateMock).toHaveBeenCalledOnce();
  });
});
