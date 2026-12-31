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

vi.mock('@/backend/features/media/media.repository', () => ({
  listMediaAssetsByUrls: vi.fn(),
}));

import { getMongoConnection } from '@/backend/integrations/database/connection';
import ProductModel from '@/backend/integrations/database/models/Product';
import { listMediaAssetsByUrls } from '@/backend/features/media/media.repository';
import {
  getAdminProductById,
  getProductById,
  listProductPageCandidates,
  listProducts,
} from './catalog.repository';

const getMongoConnectionMock = vi.mocked(getMongoConnection);
const findByIdMock = vi.mocked(ProductModel.findById);
const findMock = vi.mocked(ProductModel.find);
const listMediaAssetsByUrlsMock = vi.mocked(listMediaAssetsByUrls);

beforeEach(() => {
  vi.clearAllMocks();
  listMediaAssetsByUrlsMock.mockResolvedValue([]);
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
      primaryMaterial: 'cotton',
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
    expect(product?.primaryMaterial).toBe('cotton');
    expect(product?.color).toEqual({ name: 'Sun bright', hex: '#ffffff' });
    expect(product?.keyFeatures).toEqual([]);
    expect(product?.specifications).toEqual([]);
    expect(product?.whatsIncluded).toEqual([]);
    expect(product?.returnAllowed).toBe(false);
    expect(product?.returnPeriodDays).toBeNull();
    expect(product?.exchangeAllowed).toBe(false);
    expect(product?.exchangePeriodDays).toBeNull();
    expect(product?.faqs).toEqual([]);
    expect(product?.relatedProducts).toEqual([]);
  });

  it('maps richer product information and related product ids', async () => {
    const id = '507f1f77bcf86cd799439011';
    const relatedId = '507f1f77bcf86cd799439012';
    const doc = {
      _id: { toString: () => id },
      name: 'The Arch Bag',
      slug: 'the-arch-bag',
      description: 'A structured handbag.',
      price: 240,
      compareAtPrice: 300,
      images: [],
      categories: [],
      collections: [],
      status: 'published',
      featured: true,
      materialInfo: '',
      manufacturingInfo: '',
      color: null,
      stockQuantity: 0,
      keyFeatures: [{ icon: 'material', title: 'Structured silhouette', info: 'Holds its shape' }],
      dimensions: { unit: 'cm', length: 28, width: 22, height: 8 },
      specifications: [{ label: 'Dimensions', value: '30 x 20 cm' }],
      whatsIncluded: ['Dust bag'],
      deliveryInfo: 'Ships in 3 days',
      returnAllowed: true,
      returnPeriodDays: 7,
      exchangeAllowed: true,
      exchangePeriodDays: 10,
      warrantyInfo: '6 month warranty',
      faqs: [{ question: 'Is it leather?', answer: 'Yes.' }],
      relatedProducts: [{ toString: () => relatedId }],
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    findByIdMock.mockReturnValue({
      populate: () => ({ exec: vi.fn().mockResolvedValue(doc) }),
    } as never);

    const product = await getAdminProductById(id);

    expect(product?.keyFeatures).toEqual([
      { icon: 'material', title: 'Structured silhouette', info: 'Holds its shape' },
    ]);
    expect(product?.dimensions).toEqual({ unit: 'cm', length: 28, width: 22, height: 8 });
    expect(product?.specifications).toEqual([{ label: 'Dimensions', value: '30 x 20 cm' }]);
    expect(product?.whatsIncluded).toEqual(['Dust bag']);
    expect(product?.deliveryInfo).toBe('Ships in 3 days');
    expect(product?.returnAllowed).toBe(true);
    expect(product?.returnPeriodDays).toBe(7);
    expect(product?.exchangeAllowed).toBe(true);
    expect(product?.exchangePeriodDays).toBe(10);
    expect(product?.warrantyInfo).toBe('6 month warranty');
    expect(product?.faqs).toEqual([{ question: 'Is it leather?', answer: 'Yes.' }]);
    expect(product?.relatedProducts).toEqual([relatedId]);
  });

  it('normalizes legacy string key features and unknown icons', async () => {
    const id = '507f1f77bcf86cd799439011';
    const doc = {
      _id: { toString: () => id },
      name: 'The Arch Bag',
      slug: 'the-arch-bag',
      description: '',
      price: 0,
      compareAtPrice: null,
      images: [],
      categories: [],
      collections: [],
      status: 'draft',
      featured: false,
      keyFeatures: [
        'Structured silhouette',
        { text: 'Key latch: Easy to find', icon: 'key' },
        { text: 'Bad icon', icon: 'unknown' },
      ],
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    findByIdMock.mockReturnValue({
      populate: () => ({ exec: vi.fn().mockResolvedValue(doc) }),
    } as never);

    const product = await getAdminProductById(id);

    expect(product?.keyFeatures).toEqual([
      { icon: null, title: 'Structured silhouette', info: '' },
      { icon: 'key', title: 'Key latch', info: 'Easy to find' },
      { icon: null, title: 'Bad icon', info: '' },
    ]);
    expect(product?.dimensions).toBeNull();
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

  it('queries product page candidates in one lean targeted lookup', async () => {
    const select = vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue([]) });
    findMock.mockReturnValue({ select } as never);

    await listProductPageCandidates({
      name: 'The Arch Bag (Small)',
      relatedIds: ['p2', 'p3'],
    });

    expect(findMock).toHaveBeenCalledWith({
      status: { $in: expect.arrayContaining(['published', 'out_of_stock', 'coming_soon']) },
      $or: [
        { name: { $regex: '^\\s*The Arch Bag \\(Small\\)\\s*$', $options: 'i' } },
        { featured: true },
        { _id: { $in: ['p2', 'p3'] } },
      ],
    });
    expect(select).toHaveBeenCalledWith(
      '_id name slug price compareAtPrice images hoverImage status featured color',
    );
    expect(listMediaAssetsByUrlsMock).not.toHaveBeenCalled();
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

  it('attaches processed image assets to product images', async () => {
    const id = '507f1f77bcf86cd799439011';
    const imageUrl = 'https://cdn.example.com/catalog/1.jpg';
    listMediaAssetsByUrlsMock.mockResolvedValue([
      {
        id: 'img1',
        originalKey: 'catalog/1.jpg',
        originalUrl: imageUrl,
        originalWidth: 1200,
        originalHeight: 800,
        originalFormat: 'jpeg',
        originalSize: 2048,
        variants: [
          {
            key: 'catalog/1-320.webp',
            url: 'https://cdn.example.com/catalog/1-320.webp',
            width: 320,
            height: 213,
            format: 'webp',
            size: 400,
          },
        ],
        status: 'ready',
        error: null,
      },
    ]);
    findByIdMock.mockReturnValue({
      populate: () => ({
        exec: vi.fn().mockResolvedValue({
          _id: { toString: () => id },
          name: 'The Arch Bag',
          slug: 'the-arch-bag',
          description: '',
          price: 100,
          compareAtPrice: null,
          images: [imageUrl, 'https://cdn.example.com/catalog/legacy.jpg'],
          categories: [],
          collections: [],
          status: 'published',
          featured: false,
        }),
      }),
    } as never);

    const product = await getProductById(id);

    expect(listMediaAssetsByUrlsMock).toHaveBeenCalledWith([
      imageUrl,
      'https://cdn.example.com/catalog/legacy.jpg',
    ]);
    expect(product?.imageAssets).toHaveLength(1);
    expect(product?.imageAssets?.[0].originalUrl).toBe(imageUrl);
  });

  it('reads legacy products without a primary material as null', async () => {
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
          status: 'draft',
          featured: false,
        }),
      }),
    } as never);

    const product = await getAdminProductById(id);

    expect(product?.primaryMaterial).toBeNull();
  });
});
