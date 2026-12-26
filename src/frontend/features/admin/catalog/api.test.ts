import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createProduct, deleteProduct, updateProduct } from './api';

function mockResponse(
  body: unknown,
  options: { ok?: boolean; status?: number; jsonRejects?: boolean } = {},
): Response {
  return {
    ok: options.ok ?? true,
    status: options.status ?? 200,
    json: options.jsonRejects
      ? vi.fn().mockRejectedValue(new Error('Invalid JSON'))
      : vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('catalog product api', () => {
  it('creates a product with a JSON payload', async () => {
    vi.mocked(fetch).mockResolvedValue(mockResponse({ success: true, product: { id: 'p1' } }));

    const product = await createProduct({ name: 'The Arch Bag', categories: ['c1'], collections: [] });

    expect(fetch).toHaveBeenCalledWith(
      '/api/admin/catalog/products',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'The Arch Bag', categories: ['c1'], collections: [] }),
      }),
    );
    expect(product.id).toBe('p1');
  });

  it('throws the server message when success is false', async () => {
    vi.mocked(fetch).mockResolvedValue(
      mockResponse({ success: false, error: { message: 'Name is required' } }, { ok: false, status: 400 }),
    );

    await expect(createProduct({ name: '' })).rejects.toThrow('Name is required');
  });

  it('throws the fallback when the response is malformed', async () => {
    vi.mocked(fetch).mockResolvedValue(mockResponse(null, { jsonRejects: true }));

    await expect(updateProduct('p1', { price: 10 })).rejects.toThrow(
      'Could not save the product. Please try again.',
    );
  });

  it('updates a product using an encoded id', async () => {
    vi.mocked(fetch).mockResolvedValue(mockResponse({ success: true, product: { id: 'p1' } }));

    await updateProduct('a/b', { price: 10 });

    expect(fetch).toHaveBeenCalledWith(
      '/api/admin/catalog/products/a%2Fb',
      expect.objectContaining({ method: 'PATCH' }),
    );
  });

  it('throws the fallback on a non-OK update response', async () => {
    vi.mocked(fetch).mockResolvedValue(mockResponse({}, { ok: false, status: 500 }));

    await expect(updateProduct('p1', { price: 10 })).rejects.toThrow(
      'Could not save the product. Please try again.',
    );
  });

  it('deletes a product and surfaces delete errors', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(mockResponse({ success: true }));
    await deleteProduct('p1');
    expect(fetch).toHaveBeenCalledWith(
      '/api/admin/catalog/products/p1',
      expect.objectContaining({ method: 'DELETE' }),
    );

    vi.mocked(fetch).mockResolvedValueOnce(
      mockResponse({ success: false, error: { message: 'Product not found.' } }, { ok: false, status: 404 }),
    );
    await expect(deleteProduct('p2')).rejects.toThrow('Product not found.');
  });
});
