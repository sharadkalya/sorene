import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createProduct,
  deleteProduct,
  getCatalogImageAsset,
  presignCatalogImages,
  retryCatalogImageAsset,
  updateProduct,
  uploadCatalogImages,
} from './api';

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

describe('catalog image upload api', () => {
  it('presigns, uploads each image to R2, then confirms', async () => {
    const file = new File(['hello'], 'photo.jpg', { type: 'image/jpeg' });
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        mockResponse({
          success: true,
          files: [
            {
              key: 'catalog/k1.jpg',
              url: 'https://cdn.example.com/catalog/k1.jpg',
              uploadUrl: 'https://r2.example.com/upload/k1',
            },
          ],
        }),
      )
      .mockResolvedValueOnce(mockResponse({}, { status: 200 }))
      .mockResolvedValueOnce(
        mockResponse({
          success: true,
          files: [
            {
              id: 'img1',
              key: 'catalog/k1.jpg',
              url: 'https://cdn.example.com/catalog/k1.jpg',
              size: 5,
              originalKey: 'catalog/k1.jpg',
              originalUrl: 'https://cdn.example.com/catalog/k1.jpg',
              originalWidth: null,
              originalHeight: null,
              originalFormat: null,
              originalSize: 5,
              variants: [],
              status: 'uploaded',
              error: null,
            },
          ],
        }),
      );

    const uploaded = await uploadCatalogImages([file]);

    expect(uploaded).toEqual([
      {
        name: 'photo.jpg',
        url: 'https://cdn.example.com/catalog/k1.jpg',
        size: 5,
        asset: {
          id: 'img1',
          originalKey: 'catalog/k1.jpg',
          originalUrl: 'https://cdn.example.com/catalog/k1.jpg',
          originalWidth: null,
          originalHeight: null,
          originalFormat: null,
          originalSize: 5,
          variants: [],
          status: 'uploaded',
          error: null,
          createdAt: undefined,
          updatedAt: undefined,
        },
      },
    ]);
    expect(fetch).toHaveBeenNthCalledWith(
      1,
      '/api/admin/media/presign',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files: [{ name: 'photo.jpg', type: 'image/jpeg', size: 5 }] }),
      }),
    );
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      'https://r2.example.com/upload/k1',
      expect.objectContaining({
        method: 'PUT',
        headers: { 'Content-Type': 'image/jpeg' },
        body: file,
      }),
    );
    expect(fetch).toHaveBeenNthCalledWith(
      3,
      '/api/admin/media/confirm',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ keys: ['catalog/k1.jpg'] }),
      }),
    );
  });

  it('throws the server message when presign fails', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      mockResponse(
        { success: false, error: { message: 'Unsupported image type: application/pdf' } },
        { ok: false, status: 400 },
      ),
    );

    await expect(
      presignCatalogImages([{ name: 'doc.pdf', type: 'application/pdf', size: 10 }]),
    ).rejects.toThrow('Unsupported image type: application/pdf');
  });

  it('does not confirm when the direct R2 upload fails', async () => {
    const file = new File(['hello'], 'photo.jpg', { type: 'image/jpeg' });
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        mockResponse({
          success: true,
          files: [
            {
              key: 'catalog/k1.jpg',
              url: 'https://cdn.example.com/catalog/k1.jpg',
              uploadUrl: 'https://r2.example.com/upload/k1',
            },
          ],
        }),
      )
      .mockResolvedValueOnce(mockResponse({}, { ok: false, status: 403 }));

    await expect(uploadCatalogImages([file])).rejects.toThrow(
      'Could not upload the image to storage. Please try again.',
    );
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('fetches image status and retries processing', async () => {
    const image = {
      id: 'img/1',
      originalKey: 'catalog/k1.jpg',
      originalUrl: 'https://cdn.example.com/catalog/k1.jpg',
      originalWidth: 1200,
      originalHeight: 800,
      originalFormat: 'jpeg',
      originalSize: 5,
      variants: [],
      status: 'failed',
      error: 'Corrupted image.',
    };
    vi.mocked(fetch)
      .mockResolvedValueOnce(mockResponse({ success: true, image }))
      .mockResolvedValueOnce(mockResponse({ success: true, image: { ...image, status: 'uploaded', error: null } }));

    await expect(getCatalogImageAsset('img/1')).resolves.toMatchObject({ status: 'failed' });
    expect(fetch).toHaveBeenNthCalledWith(1, '/api/admin/media/img%2F1');

    await expect(retryCatalogImageAsset('img/1')).resolves.toMatchObject({ status: 'uploaded' });
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      '/api/admin/media/img%2F1/retry',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('throws safe errors when image status requests fail', async () => {
    vi.mocked(fetch).mockResolvedValue(
      mockResponse({ success: false, error: { message: 'Image not found.' } }, { ok: false, status: 404 }),
    );
    await expect(getCatalogImageAsset('missing')).rejects.toThrow('Image not found.');
    await expect(retryCatalogImageAsset('missing')).rejects.toThrow('Image not found.');
  });
});
