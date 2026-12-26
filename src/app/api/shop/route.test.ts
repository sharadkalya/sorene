import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '@/backend/errors';
import type { StorefrontCatalog } from '@/backend/features/catalog/catalog.types';

vi.mock('@/backend/features/catalog/catalog.service', () => ({
  getStorefrontCatalogFromQuery: vi.fn(),
}));

import { getStorefrontCatalogFromQuery } from '@/backend/features/catalog/catalog.service';
import { GET, POST } from './route';

const getCatalogMock = vi.mocked(getStorefrontCatalogFromQuery);

const catalog: StorefrontCatalog = {
  products: [],
  categories: [],
  collections: [],
  categoryCounts: {},
  collectionCounts: {},
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GET /api/shop', () => {
  it('passes query filters and sort to the catalog service', async () => {
    getCatalogMock.mockResolvedValue(catalog);

    const request = new NextRequest(
      'http://localhost/api/shop?category=tote-bags,shoulder-bags&collection=summer&q=bag&minPrice=100&maxPrice=500&sort=discount',
    );
    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ success: true, products: [] });
    expect(getCatalogMock).toHaveBeenCalledWith({
      category: 'tote-bags,shoulder-bags',
      collection: 'summer',
      q: 'bag',
      minPrice: '100',
      maxPrice: '500',
      sort: 'discount',
    });
  });

  it('supports repeated category params as an array', async () => {
    getCatalogMock.mockResolvedValue(catalog);

    const request = new NextRequest(
      'http://localhost/api/shop?category=tote-bags&category=shoulder-bags&sort=price-asc',
    );
    await GET(request);

    expect(getCatalogMock).toHaveBeenCalledWith({
      category: ['tote-bags', 'shoulder-bags'],
      sort: 'price-asc',
    });
  });

  it('returns 400 for validation errors', async () => {
    getCatalogMock.mockRejectedValue(new AppError('VALIDATION_ERROR', 'Invalid sort.'));

    const request = new NextRequest('http://localhost/api/shop?sort=unknown');
    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatchObject({ code: 'VALIDATION_ERROR', message: 'Invalid sort.' });
  });
});

describe('POST /api/shop', () => {
  it('merges query params with JSON body filters', async () => {
    getCatalogMock.mockResolvedValue(catalog);

    const request = new NextRequest('http://localhost/api/shop?sort=price-asc&q=bag', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sort: 'discount', collection: ['summer'], minPrice: 200 }),
    });
    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(getCatalogMock).toHaveBeenCalledWith({
      sort: 'discount',
      q: 'bag',
      collection: ['summer'],
      minPrice: 200,
    });
  });

  it('accepts query params without a body', async () => {
    getCatalogMock.mockResolvedValue(catalog);

    const request = new NextRequest('http://localhost/api/shop?sort=newest', { method: 'POST' });
    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(getCatalogMock).toHaveBeenCalledWith({ sort: 'newest' });
  });

  it('rejects a malformed JSON body', async () => {
    const request = new NextRequest('http://localhost/api/shop', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad',
    });
    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(getCatalogMock).not.toHaveBeenCalled();
  });
});
