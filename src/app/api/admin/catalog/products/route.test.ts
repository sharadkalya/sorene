import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/auth/requireAdmin', () => ({
  requireAdminApi: vi.fn(),
}));

vi.mock('@/backend/cache', () => ({
  revalidateCatalogCache: vi.fn(),
}));

vi.mock('@/backend/features/catalog/catalog.service', () => ({
  createProduct: vi.fn(),
  getAdminProducts: vi.fn(),
}));

import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { revalidateCatalogCache } from '@/backend/cache';
import { createProduct } from '@/backend/features/catalog/catalog.service';
import { POST } from './route';

const requireAdminMock = vi.mocked(requireAdminApi);
const revalidateMock = vi.mocked(revalidateCatalogCache);
const createMock = vi.mocked(createProduct);

beforeEach(() => {
  vi.clearAllMocks();
  requireAdminMock.mockResolvedValue(null);
});

describe('POST /api/admin/catalog/products', () => {
  it('creates the product and invalidates the catalog cache', async () => {
    createMock.mockResolvedValue({ id: 'p1', slug: 'the-arch-bag' } as never);
    const request = new NextRequest('http://localhost/api/admin/catalog/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'The Arch Bag' }),
    });

    const response = await POST(request);

    expect(response.status).toBe(201);
    expect(createMock).toHaveBeenCalledWith({ name: 'The Arch Bag' });
    expect(revalidateMock).toHaveBeenCalledOnce();
  });
});
