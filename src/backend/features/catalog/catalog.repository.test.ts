import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/integrations/database/connection', () => ({
  getMongoConnection: vi.fn(),
}));

vi.mock('@/backend/integrations/database/models/Category', () => ({
  default: {},
}));

vi.mock('@/backend/integrations/database/models/Collection', () => ({
  default: {},
}));

vi.mock('@/backend/integrations/database/models/Product', () => ({
  default: { findById: vi.fn(), find: vi.fn() },
}));

import { getMongoConnection } from '@/backend/integrations/database/connection';
import ProductModel from '@/backend/integrations/database/models/Product';
import { getAdminProductById, getProductById, listProducts } from './catalog.repository';

const getMongoConnectionMock = vi.mocked(getMongoConnection);
const findByIdMock = vi.mocked(ProductModel.findById);
const findMock = vi.mocked(ProductModel.find);

beforeEach(() => {
  vi.clearAllMocks();
});

describe('catalog.repository products', () => {
  it('returns null without querying for invalid product ids', async () => {
    await expect(getProductById('not-an-id')).resolves.toBeNull();
    await expect(getAdminProductById('not-an-id')).resolves.toBeNull();

    expect(getMongoConnectionMock).not.toHaveBeenCalled();
    expect(findByIdMock).not.toHaveBeenCalled();
  });

  it('returns the admin product with its stock quantity', async () => {
    const id = '507f1f77bcf86cd799439011';
    const doc = {
      _id: { toString: () => id },
      name: 'The Arch Bag',
      slug: 'the-arch-bag',
      description: '',
      price: 0,
      compareAtPrice: null,
      images: ['https://cdn.example.com/catalog/1.jpg', 'https://cdn.example.com/catalog/2.jpg'],
      hoverImage: 'https://cdn.example.com/catalog/2.jpg',
      categories: [],
      collections: [],
      status: 'draft',
      featured: false,
      materialInfo: '',
      manufacturingInfo: '',
      color: { name: 'Sun bright', hex: '#ffffff' },
      stockQuantity: 6,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    findByIdMock.mockReturnValue({
      populate: () => ({ exec: vi.fn().mockResolvedValue(doc) }),
    } as never);

    const product = await getAdminProductById(id);

    expect(product?.id).toBe(id);
    expect(product?.stockQuantity).toBe(6);
    expect(product?.hoverImage).toBe('https://cdn.example.com/catalog/2.jpg');
    expect(product?.color).toEqual({ name: 'Sun bright', hex: '#ffffff' });
  });

  it('filters featured products when requested', async () => {
    findMock.mockReturnValue({
      populate: () => ({
        sort: () => ({ exec: vi.fn().mockResolvedValue([]) }),
      }),
    } as never);

    await listProducts({ statuses: ['published'], featured: true, sort: 'featured' });

    expect(findMock).toHaveBeenCalledWith({ status: { $in: ['published'] }, featured: true });
  });

  it('leaves relevance results in natural order without sorting', async () => {
    const exec = vi.fn().mockResolvedValue([]);
    const populate = vi.fn().mockReturnValue({ exec });
    findMock.mockReturnValue({ populate } as never);

    await listProducts({ statuses: ['published'], sort: 'relevance' });

    expect(populate).toHaveBeenCalledWith('categories collections');
    expect(exec).toHaveBeenCalled();
  });

  it('reads legacy active products as published', async () => {
    const id = '507f1f77bcf86cd799439011';
    findByIdMock.mockReturnValue({
      populate: () => ({
        exec: vi.fn().mockResolvedValue({
          _id: { toString: () => id },
          name: 'Legacy Bag',
          slug: 'legacy-bag',
          description: '',
          price: 100,
          compareAtPrice: null,
          images: [],
          categories: [],
          collections: [],
          status: 'active',
          featured: false,
        }),
      }),
    } as never);

    const product = await getAdminProductById(id);

    expect(product?.status).toBe('published');
  });
});
