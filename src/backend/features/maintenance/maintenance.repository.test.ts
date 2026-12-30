import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/integrations/database/connection', () => ({
  getMongoConnection: vi.fn(),
}));

vi.mock('@/backend/integrations/database/models/BlogPost', () => ({
  default: { find: vi.fn() },
}));

vi.mock('@/backend/integrations/database/models/Category', () => ({
  default: { find: vi.fn() },
}));

vi.mock('@/backend/integrations/database/models/Collection', () => ({
  default: { find: vi.fn() },
}));

vi.mock('@/backend/integrations/database/models/Customer', () => ({
  default: { find: vi.fn() },
}));

vi.mock('@/backend/integrations/database/models/Order', () => ({
  default: { find: vi.fn() },
}));

vi.mock('@/backend/integrations/database/models/Product', () => ({
  default: { find: vi.fn() },
}));

vi.mock('@/backend/integrations/database/models/MediaImage', () => ({
  default: { find: vi.fn() },
}));

vi.mock('@/backend/integrations/database/models/StorefrontSettings', () => ({
  default: { find: vi.fn() },
}));

import { getMongoConnection } from '@/backend/integrations/database/connection';
import BlogPostModel from '@/backend/integrations/database/models/BlogPost';
import CategoryModel from '@/backend/integrations/database/models/Category';
import CollectionModel from '@/backend/integrations/database/models/Collection';
import CustomerModel from '@/backend/integrations/database/models/Customer';
import MediaImageModel from '@/backend/integrations/database/models/MediaImage';
import OrderModel from '@/backend/integrations/database/models/Order';
import ProductModel from '@/backend/integrations/database/models/Product';
import StorefrontSettingsModel from '@/backend/integrations/database/models/StorefrontSettings';
import { listReferencedImageUrls } from './maintenance.repository';

function mockQuery(docs: unknown[]) {
  return {
    select: () => ({
      exec: vi.fn().mockResolvedValue(docs),
    }),
  } as never;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(ProductModel.find).mockReturnValue(mockQuery([{ images: [] }]));
  vi.mocked(CategoryModel.find).mockReturnValue(mockQuery([]));
  vi.mocked(CollectionModel.find).mockReturnValue(mockQuery([]));
  vi.mocked(BlogPostModel.find).mockReturnValue(mockQuery([]));
  vi.mocked(CustomerModel.find).mockReturnValue(mockQuery([]));
  vi.mocked(OrderModel.find).mockReturnValue(mockQuery([]));
  vi.mocked(MediaImageModel.find).mockReturnValue(mockQuery([]));
  vi.mocked(StorefrontSettingsModel.find).mockReturnValue(mockQuery([]));
});

describe('listReferencedImageUrls', () => {
  it('collects image urls from every model including order snapshots', async () => {
    vi.mocked(ProductModel.find).mockReturnValue(
      mockQuery([
        { images: ['https://cdn.example.com/catalog/a.jpg', ''] },
        { images: ['https://cdn.example.com/catalog/a.jpg', 'https://cdn.example.com/catalog/b.jpg'] },
      ]),
    );
    vi.mocked(CategoryModel.find).mockReturnValue(
      mockQuery([{ imageUrl: 'https://cdn.example.com/category.jpg' }]),
    );
    vi.mocked(CollectionModel.find).mockReturnValue(
      mockQuery([{ imageUrl: 'https://cdn.example.com/collection.jpg' }]),
    );
    vi.mocked(BlogPostModel.find).mockReturnValue(
      mockQuery([{ coverImageUrl: 'https://cdn.example.com/blog.jpg' }]),
    );
    vi.mocked(CustomerModel.find).mockReturnValue(
      mockQuery([{ profilePicUrl: 'https://cdn.example.com/avatar.jpg' }]),
    );
    vi.mocked(OrderModel.find).mockReturnValue(
      mockQuery([
        { items: [{ image: 'https://cdn.example.com/order-a.jpg' }, { image: '' }] },
        { items: [{ image: 'https://cdn.example.com/catalog/a.jpg' }] },
      ]),
    );

    const urls = await listReferencedImageUrls();

    expect(getMongoConnection).toHaveBeenCalledTimes(1);
    expect(urls).toEqual(
      expect.arrayContaining([
        'https://cdn.example.com/catalog/a.jpg',
        'https://cdn.example.com/catalog/b.jpg',
        'https://cdn.example.com/category.jpg',
        'https://cdn.example.com/collection.jpg',
        'https://cdn.example.com/blog.jpg',
        'https://cdn.example.com/avatar.jpg',
        'https://cdn.example.com/order-a.jpg',
      ]),
    );
    expect(urls).toHaveLength(7);
  });

  it('keeps original media urls and generated variants referenced', async () => {
    vi.mocked(MediaImageModel.find).mockReturnValue(
      mockQuery([
        {
          originalUrl: 'https://cdn.example.com/catalog/original.jpg',
          variants: [
            { url: 'https://cdn.example.com/catalog/original-320.webp' },
            { url: 'https://cdn.example.com/catalog/original-640.webp' },
          ],
        },
      ]),
    );

    const urls = await listReferencedImageUrls();

    expect(urls).toEqual(
      expect.arrayContaining([
        'https://cdn.example.com/catalog/original.jpg',
        'https://cdn.example.com/catalog/original-320.webp',
        'https://cdn.example.com/catalog/original-640.webp',
      ]),
    );
  });

  it('keeps standalone product photos and storefront settings photos referenced', async () => {
    vi.mocked(ProductModel.find).mockReturnValue(
      mockQuery([
        {
          images: ['https://cdn.example.com/catalog/a.jpg'],
          lifestyleImage: 'https://cdn.example.com/catalog/lifestyle.jpg',
          cutoutImage: 'https://cdn.example.com/catalog/cutout.png',
          pouchImage: 'https://cdn.example.com/catalog/pouch.webp',
        },
      ]),
    );
    vi.mocked(StorefrontSettingsModel.find).mockReturnValue(
      mockQuery([
        {
          settings: {
            shop: { feature: { imageUrl: 'https://cdn.example.com/feature.jpg' } },
            pouches: [{ imageUrl: 'https://cdn.example.com/pouches/olive.webp' }],
          },
        },
      ]),
    );

    const urls = await listReferencedImageUrls();

    expect(urls).toEqual(
      expect.arrayContaining([
        'https://cdn.example.com/catalog/lifestyle.jpg',
        'https://cdn.example.com/catalog/cutout.png',
        'https://cdn.example.com/catalog/pouch.webp',
        'https://cdn.example.com/feature.jpg',
        'https://cdn.example.com/pouches/olive.webp',
      ]),
    );
  });
});
