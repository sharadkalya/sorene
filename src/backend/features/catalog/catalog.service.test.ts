import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createCategory,
  createProduct,
  deleteProduct,
  getAdminProduct,
  getAdminProducts,
  getRelatedProducts,
  getStorefrontCatalog,
  getStorefrontCatalogFromQuery,
  getStorefrontProductBySlug,
  getStorefrontProductPage,
  getStorefrontProducts,
  updateProduct,
} from './catalog.service';
import * as repo from './catalog.repository';

vi.mock('./catalog.repository', () => ({
  categorySlugExists: vi.fn(),
  collectionSlugExists: vi.fn(),
  productSlugExists: vi.fn(),
  createCategory: vi.fn(),
  createCollection: vi.fn(),
  createProduct: vi.fn(),
  getCategoryById: vi.fn(),
  getCollectionById: vi.fn(),
  getProductById: vi.fn(),
  getAdminProductById: vi.fn(),
  updateCategory: vi.fn(),
  updateCollection: vi.fn(),
  updateProduct: vi.fn(),
  deleteCategory: vi.fn(),
  deleteCollection: vi.fn(),
  deleteProduct: vi.fn(),
  removeCategoryFromProducts: vi.fn(),
  removeCollectionFromProducts: vi.fn(),
  listCategories: vi.fn(),
  listCollections: vi.fn(),
  listProducts: vi.fn(),
  listAdminProducts: vi.fn(),
  getActiveProductsBySlugs: vi.fn(),
  decrementProductStock: vi.fn(),
  getProductBySlug: vi.fn(),
  findProductBySlug: vi.fn(),
  listProductPageCandidates: vi.fn(),
  attachProductImageAssets: vi.fn(),
  findCategoriesBySlugs: vi.fn(),
  findCollectionsBySlugs: vi.fn(),
  findExistingCategoryIds: vi.fn(),
  findExistingCollectionIds: vi.fn(),
  findExistingProductIds: vi.fn(),
  listVisibleProductsByIds: vi.fn(),
  removeRelatedProductFromProducts: vi.fn(),
  countActiveProductsByCategory: vi.fn(),
  countActiveProductsByCollection: vi.fn(),
}));

const categoryRecord = {
  id: 'c1',
  name: 'Tote Bags',
  slug: 'tote-bags',
  description: '',
  imageUrl: '',
  isActive: true,
  createdAt: '',
  updatedAt: '',
};

const productRecord = {
  id: 'p1',
  name: 'The Arch Bag',
  slug: 'the-arch-bag',
  description: 'A structured handbag.',
  price: 240,
  compareAtPrice: null,
  images: [],
  hoverImage: null,
  categories: [],
  collections: [],
  status: 'draft' as const,
  featured: false,
  materialInfo: '',
  manufacturingInfo: '',
  primaryMaterial: 'artificial_leather' as const,
  color: null,
  stockQuantity: 0,
  keyFeatures: [],
  specifications: [],
  whatsIncluded: [],
  deliveryInfo: '',
  returnAllowed: false,
  returnPeriodDays: null,
  exchangeAllowed: false,
  exchangePeriodDays: null,
  warrantyInfo: '',
  faqs: [],
  hsnCode: null,
  gstRatePercent: null,
  relatedProducts: [],
  createdAt: '',
  updatedAt: '',
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(repo.listCategories).mockResolvedValue([]);
  vi.mocked(repo.listCollections).mockResolvedValue([]);
  vi.mocked(repo.countActiveProductsByCategory).mockResolvedValue({});
  vi.mocked(repo.countActiveProductsByCollection).mockResolvedValue({});
  vi.mocked(repo.listProducts).mockResolvedValue([]);
  vi.mocked(repo.findExistingProductIds).mockResolvedValue([]);
  vi.mocked(repo.listVisibleProductsByIds).mockResolvedValue([]);
  vi.mocked(repo.findProductBySlug).mockResolvedValue(null);
  vi.mocked(repo.listProductPageCandidates).mockResolvedValue([]);
  vi.mocked(repo.attachProductImageAssets).mockImplementation(async (products) =>
    products.map((product) => ({ ...product, imageAssets: [] })),
  );
});

describe('createCategory', () => {
  it('generates a slug from the name and persists the category', async () => {
    vi.mocked(repo.categorySlugExists).mockResolvedValue(false);
    vi.mocked(repo.createCategory).mockResolvedValue(categoryRecord);

    await createCategory({ name: 'Tote Bags', isActive: true });

    expect(repo.createCategory).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Tote Bags', slug: 'tote-bags', isActive: true }),
    );
  });

  it('suffixes the slug when it already exists', async () => {
    vi.mocked(repo.categorySlugExists).mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    vi.mocked(repo.createCategory).mockResolvedValue({ ...categoryRecord, slug: 'tote-bags-2' });

    await createCategory({ name: 'Tote Bags' });

    expect(repo.createCategory).toHaveBeenCalledWith(expect.objectContaining({ slug: 'tote-bags-2' }));
  });
});

describe('createProduct', () => {
  it('rejects unknown category references', async () => {
    vi.mocked(repo.findExistingCategoryIds).mockResolvedValue(['cat1']);

    await expect(
      createProduct({
        name: 'The Arch Bag',
        description: 'A structured handbag.',
        price: 240,
        categories: ['cat1', 'missing'],
        collections: [],
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    expect(repo.createProduct).not.toHaveBeenCalled();
  });

  it('persists the product with a generated slug', async () => {
    vi.mocked(repo.findExistingCategoryIds).mockResolvedValue(['cat1']);
    vi.mocked(repo.findExistingCollectionIds).mockResolvedValue([]);
    vi.mocked(repo.productSlugExists).mockResolvedValue(false);
    vi.mocked(repo.createProduct).mockResolvedValue(productRecord);

    await createProduct({
      name: 'The Arch Bag',
      description: 'A structured handbag.',
      price: 240,
      categories: ['cat1'],
      collections: [],
      status: 'published',
    });

    expect(repo.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({ slug: 'the-arch-bag', status: 'published' }),
    );
  });

  it('creates a minimal draft product from the name and taxonomies', async () => {
    vi.mocked(repo.findExistingCategoryIds).mockResolvedValue(['cat1']);
    vi.mocked(repo.findExistingCollectionIds).mockResolvedValue([]);
    vi.mocked(repo.productSlugExists).mockResolvedValue(false);
    vi.mocked(repo.createProduct).mockResolvedValue(productRecord);

    await createProduct({ name: 'The Arch Bag', categories: ['cat1'], collections: [] });

    expect(repo.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: 'the-arch-bag',
        description: '',
        price: 0,
        status: 'draft',
      }),
    );
  });

  it('rejects a product name without letters or numbers', async () => {
    vi.mocked(repo.findExistingCategoryIds).mockResolvedValue([]);
    vi.mocked(repo.findExistingCollectionIds).mockResolvedValue([]);

    await expect(createProduct({ name: '!!!' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });

    expect(repo.createProduct).not.toHaveBeenCalled();
  });

  it('persists material, manufacturing, and stock fields', async () => {
    vi.mocked(repo.findExistingCategoryIds).mockResolvedValue([]);
    vi.mocked(repo.findExistingCollectionIds).mockResolvedValue([]);
    vi.mocked(repo.productSlugExists).mockResolvedValue(false);
    vi.mocked(repo.createProduct).mockResolvedValue({ ...productRecord, stockQuantity: 5 });

    await createProduct({
      name: 'The Arch Bag',
      description: 'A structured handbag.',
      price: 240,
      categories: [],
      collections: [],
      materialInfo: 'Full-grain leather',
      manufacturingInfo: 'Handcrafted in Kolkata',
      stockQuantity: 5,
    });

    expect(repo.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({
        materialInfo: 'Full-grain leather',
        manufacturingInfo: 'Handcrafted in Kolkata',
        stockQuantity: 5,
      }),
    );
  });

  it('persists optional HSN and product-specific GST rate without defaults', async () => {
    vi.mocked(repo.productSlugExists).mockResolvedValue(false);
    vi.mocked(repo.createProduct).mockResolvedValue(productRecord);

    await createProduct({ name: 'The Arch Bag' });
    expect(repo.createProduct).toHaveBeenLastCalledWith(
      expect.objectContaining({
        primaryMaterial: 'artificial_leather',
        hsnCode: null,
        gstRatePercent: null,
      }),
    );

    await createProduct({
      name: 'The Arch Bag',
      primaryMaterial: 'cotton',
      hsnCode: '42022110',
      gstRatePercent: 12,
    });
    expect(repo.createProduct).toHaveBeenLastCalledWith(
      expect.objectContaining({
        primaryMaterial: 'cotton',
        hsnCode: '42022110',
        gstRatePercent: 12,
      }),
    );
  });

  it('normalizes and persists the product color', async () => {
    vi.mocked(repo.findExistingCategoryIds).mockResolvedValue([]);
    vi.mocked(repo.findExistingCollectionIds).mockResolvedValue([]);
    vi.mocked(repo.productSlugExists).mockResolvedValue(false);
    vi.mocked(repo.createProduct).mockResolvedValue({
      ...productRecord,
      color: { name: 'Sun bright', hex: '#ffffff' },
    });

    await createProduct({
      name: 'The Arch Bag',
      color: { name: 'Sun bright', hex: '#FFF' },
    });

    expect(repo.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({ color: { name: 'Sun bright', hex: '#ffffff' } }),
    );
  });

  it('persists a hover image that belongs to the product images', async () => {
    vi.mocked(repo.findExistingCategoryIds).mockResolvedValue([]);
    vi.mocked(repo.findExistingCollectionIds).mockResolvedValue([]);
    vi.mocked(repo.productSlugExists).mockResolvedValue(false);
    vi.mocked(repo.createProduct).mockResolvedValue({
      ...productRecord,
      hoverImage: 'https://example.com/2.jpg',
    });

    await createProduct({
      name: 'The Arch Bag',
      images: ['https://example.com/1.jpg', 'https://example.com/2.jpg'],
      hoverImage: 'https://example.com/2.jpg',
    });

    expect(repo.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({ hoverImage: 'https://example.com/2.jpg' }),
    );
  });

  it('rejects a hover image that is not one of the product images', async () => {
    vi.mocked(repo.findExistingCategoryIds).mockResolvedValue([]);
    vi.mocked(repo.findExistingCollectionIds).mockResolvedValue([]);

    await expect(
      createProduct({
        name: 'The Arch Bag',
        images: ['https://example.com/1.jpg'],
        hoverImage: 'https://example.com/other.jpg',
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    expect(repo.createProduct).not.toHaveBeenCalled();
  });

  it('applies return and exchange defaults to newly created products', async () => {
    vi.mocked(repo.productSlugExists).mockResolvedValue(false);
    vi.mocked(repo.createProduct).mockResolvedValue(productRecord);

    await createProduct({ name: 'The Arch Bag' });

    expect(repo.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({
        returnAllowed: true,
        returnPeriodDays: 7,
        exchangeAllowed: true,
        exchangePeriodDays: 7,
      }),
    );
  });

  it('persists richer product information and dedupes related products', async () => {
    vi.mocked(repo.productSlugExists).mockResolvedValue(false);
    vi.mocked(repo.findExistingProductIds).mockResolvedValue(['p2']);
    vi.mocked(repo.createProduct).mockResolvedValue(productRecord);

    await createProduct({
      name: 'The Arch Bag',
      keyFeatures: [{ icon: 'material', title: 'Structured silhouette', info: 'Holds its shape' }],
      dimensions: { unit: 'cm', length: 28, width: 22, height: 8 },
      specifications: [{ label: 'Dimensions', value: '30 x 20 cm' }],
      whatsIncluded: ['Dust bag'],
      deliveryInfo: 'Ships in 3 days',
      warrantyInfo: '6 month warranty',
      faqs: [{ question: 'Is it leather?', answer: 'Yes.' }],
      relatedProducts: ['p2', 'p2'],
    });

    expect(repo.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({
        keyFeatures: [{ icon: 'material', title: 'Structured silhouette', info: 'Holds its shape' }],
        dimensions: { unit: 'cm', length: 28, width: 22, height: 8 },
        specifications: [{ label: 'Dimensions', value: '30 x 20 cm' }],
        whatsIncluded: ['Dust bag'],
        deliveryInfo: 'Ships in 3 days',
        warrantyInfo: '6 month warranty',
        faqs: [{ question: 'Is it leather?', answer: 'Yes.' }],
        relatedProducts: ['p2'],
      }),
    );
  });

  it('persists lifestyle, cutout and pouch photos on create', async () => {
    vi.mocked(repo.productSlugExists).mockResolvedValue(false);
    vi.mocked(repo.createProduct).mockResolvedValue(productRecord);

    await createProduct({
      name: 'The Arch Bag',
      images: ['https://example.com/1.jpg'],
      lifestyleImage: 'https://example.com/1.jpg',
      cutoutImage: 'https://example.com/cutout.png',
      pouchImage: 'https://example.com/pouch.webp',
    });

    expect(repo.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({
        lifestyleImage: 'https://example.com/1.jpg',
        cutoutImage: 'https://example.com/cutout.png',
        pouchImage: 'https://example.com/pouch.webp',
      }),
    );
  });

  it('rejects a lifestyle photo that is not one of the product images', async () => {
    vi.mocked(repo.productSlugExists).mockResolvedValue(false);

    await expect(
      createProduct({
        name: 'The Arch Bag',
        images: ['https://example.com/1.jpg'],
        lifestyleImage: 'https://example.com/other.jpg',
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    expect(repo.createProduct).not.toHaveBeenCalled();
  });

  it('rejects related products that do not exist', async () => {
    vi.mocked(repo.productSlugExists).mockResolvedValue(false);
    vi.mocked(repo.findExistingProductIds).mockResolvedValue([]);

    await expect(
      createProduct({ name: 'The Arch Bag', relatedProducts: ['missing'] }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    expect(repo.createProduct).not.toHaveBeenCalled();
  });
});

describe('updateProduct', () => {
  it('persists the internal stock and detail fields when provided', async () => {
    vi.mocked(repo.getProductById).mockResolvedValue(productRecord);
    vi.mocked(repo.updateProduct).mockResolvedValue({ ...productRecord, stockQuantity: 3 });

    await updateProduct('p1', { stockQuantity: 3, materialInfo: 'Canvas' });

    expect(repo.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({ stockQuantity: 3, materialInfo: 'Canvas' }),
    );
  });

  it('updates and clears HSN and GST rate when provided', async () => {
    vi.mocked(repo.getProductById).mockResolvedValue(productRecord);
    vi.mocked(repo.updateProduct).mockResolvedValue(productRecord);

    await updateProduct('p1', {
      primaryMaterial: 'jute',
      hsnCode: '42022110',
      gstRatePercent: 5,
    });
    expect(repo.updateProduct).toHaveBeenLastCalledWith(
      'p1',
      expect.objectContaining({
        primaryMaterial: 'jute',
        hsnCode: '42022110',
        gstRatePercent: 5,
      }),
    );

    await updateProduct('p1', { hsnCode: null, gstRatePercent: null });
    expect(repo.updateProduct).toHaveBeenLastCalledWith(
      'p1',
      expect.objectContaining({ hsnCode: null, gstRatePercent: null }),
    );
  });

  it('rejects a rename that cannot produce a slug', async () => {
    vi.mocked(repo.getProductById).mockResolvedValue(productRecord);

    await expect(updateProduct('p1', { name: '!!!' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });

    expect(repo.updateProduct).not.toHaveBeenCalled();
  });

  it('normalizes the color on update and clears it when null', async () => {
    vi.mocked(repo.getProductById).mockResolvedValue(productRecord);
    vi.mocked(repo.updateProduct).mockResolvedValue(productRecord);

    await updateProduct('p1', { color: { name: 'Sun bright', hex: '#FFF' } });
    expect(repo.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({ color: { name: 'Sun bright', hex: '#ffffff' } }),
    );

    await updateProduct('p1', { color: null });
    expect(repo.updateProduct).toHaveBeenCalledWith('p1', expect.objectContaining({ color: null }));
  });

  it('updates and clears the hover image', async () => {
    const images = [
      'https://example.com/1.jpg',
      'https://example.com/2.jpg',
      'https://example.com/3.jpg',
    ];
    vi.mocked(repo.getProductById).mockResolvedValue({
      ...productRecord,
      images,
      hoverImage: 'https://example.com/2.jpg',
    });
    vi.mocked(repo.updateProduct).mockResolvedValue(productRecord);

    await updateProduct('p1', { hoverImage: 'https://example.com/3.jpg' });
    expect(repo.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({ hoverImage: 'https://example.com/3.jpg' }),
    );

    await updateProduct('p1', { hoverImage: null });
    expect(repo.updateProduct).toHaveBeenCalledWith('p1', expect.objectContaining({ hoverImage: null }));
  });

  it('rejects a hover image not present in the product images', async () => {
    vi.mocked(repo.getProductById).mockResolvedValue({
      ...productRecord,
      images: ['https://example.com/1.jpg'],
    });

    await expect(
      updateProduct('p1', { hoverImage: 'https://example.com/other.jpg' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    expect(repo.updateProduct).not.toHaveBeenCalled();
  });

  it('clears a stale hover image when its image is removed', async () => {
    vi.mocked(repo.getProductById).mockResolvedValue({
      ...productRecord,
      images: ['https://example.com/1.jpg', 'https://example.com/2.jpg'],
      hoverImage: 'https://example.com/2.jpg',
    });
    vi.mocked(repo.updateProduct).mockResolvedValue(productRecord);

    await updateProduct('p1', { images: ['https://example.com/1.jpg'] });

    expect(repo.updateProduct).toHaveBeenCalledWith('p1', expect.objectContaining({ hoverImage: null }));
  });

  it('updates and clears lifestyle, cutout and pouch photos', async () => {
    const images = ['https://example.com/1.jpg', 'https://example.com/2.jpg'];
    vi.mocked(repo.getProductById).mockResolvedValue({
      ...productRecord,
      images,
      lifestyleImage: 'https://example.com/1.jpg',
    });
    vi.mocked(repo.updateProduct).mockResolvedValue(productRecord);

    await updateProduct('p1', {
      lifestyleImage: 'https://example.com/2.jpg',
      cutoutImage: 'https://example.com/cutout.png',
      pouchImage: 'https://example.com/pouch.webp',
    });
    expect(repo.updateProduct).toHaveBeenLastCalledWith(
      'p1',
      expect.objectContaining({
        lifestyleImage: 'https://example.com/2.jpg',
        cutoutImage: 'https://example.com/cutout.png',
        pouchImage: 'https://example.com/pouch.webp',
      }),
    );

    await updateProduct('p1', { cutoutImage: null, pouchImage: null });
    expect(repo.updateProduct).toHaveBeenLastCalledWith(
      'p1',
      expect.objectContaining({ cutoutImage: null, pouchImage: null }),
    );
  });

  it('clears a stale lifestyle photo when its image is removed', async () => {
    vi.mocked(repo.getProductById).mockResolvedValue({
      ...productRecord,
      images: ['https://example.com/1.jpg', 'https://example.com/2.jpg'],
      lifestyleImage: 'https://example.com/2.jpg',
    });
    vi.mocked(repo.updateProduct).mockResolvedValue(productRecord);

    await updateProduct('p1', { images: ['https://example.com/1.jpg'] });

    expect(repo.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({ lifestyleImage: null }),
    );
  });

  it('persists richer product information and policy fields on update', async () => {
    vi.mocked(repo.getProductById).mockResolvedValue(productRecord);
    vi.mocked(repo.findExistingProductIds).mockResolvedValue(['p2']);
    vi.mocked(repo.updateProduct).mockResolvedValue(productRecord);

    await updateProduct('p1', {
      keyFeatures: [{ icon: 'material', title: 'Structured silhouette', info: 'Holds its shape' }],
      dimensions: { unit: 'mm', length: 280, width: 220, height: 80 },
      specifications: [{ label: 'Dimensions', value: '30 x 20 cm' }],
      whatsIncluded: ['Dust bag'],
      deliveryInfo: 'Ships in 3 days',
      returnAllowed: false,
      returnPeriodDays: 7,
      exchangeAllowed: true,
      exchangePeriodDays: 10,
      warrantyInfo: '6 month warranty',
      faqs: [{ question: 'Is it leather?', answer: 'Yes.' }],
      relatedProducts: ['p2'],
    });

    expect(repo.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({
        keyFeatures: [{ icon: 'material', title: 'Structured silhouette', info: 'Holds its shape' }],
        dimensions: { unit: 'mm', length: 280, width: 220, height: 80 },
        specifications: [{ label: 'Dimensions', value: '30 x 20 cm' }],
        whatsIncluded: ['Dust bag'],
        deliveryInfo: 'Ships in 3 days',
        returnAllowed: false,
        returnPeriodDays: 7,
        exchangeAllowed: true,
        exchangePeriodDays: 10,
        warrantyInfo: '6 month warranty',
        faqs: [{ question: 'Is it leather?', answer: 'Yes.' }],
        relatedProducts: ['p2'],
      }),
    );
  });

  it('requires a period when enabling returns or exchanges on update', async () => {
    vi.mocked(repo.getProductById).mockResolvedValue(productRecord);

    await expect(updateProduct('p1', { returnAllowed: true })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    await expect(updateProduct('p1', { exchangeAllowed: true })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });

    expect(repo.updateProduct).not.toHaveBeenCalled();
  });

  it('allows returns and exchanges to be configured independently', async () => {
    vi.mocked(repo.getProductById).mockResolvedValue({
      ...productRecord,
      returnAllowed: true,
      returnPeriodDays: 7,
      exchangeAllowed: true,
      exchangePeriodDays: 7,
    });
    vi.mocked(repo.updateProduct).mockResolvedValue(productRecord);

    await updateProduct('p1', {
      returnAllowed: false,
      returnPeriodDays: 7,
      exchangeAllowed: true,
      exchangePeriodDays: 10,
    });

    expect(repo.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({
        returnAllowed: false,
        returnPeriodDays: 7,
        exchangeAllowed: true,
        exchangePeriodDays: 10,
      }),
    );
  });

  it('rejects relating a product to itself', async () => {
    vi.mocked(repo.getProductById).mockResolvedValue(productRecord);

    await expect(updateProduct('p1', { relatedProducts: ['p1'] })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });

    expect(repo.findExistingProductIds).not.toHaveBeenCalled();
    expect(repo.updateProduct).not.toHaveBeenCalled();
  });
});

describe('deleteProduct', () => {
  it('deletes the product and removes it from related product lists', async () => {
    vi.mocked(repo.getProductById).mockResolvedValue(productRecord);
    vi.mocked(repo.deleteProduct).mockResolvedValue(true);

    await deleteProduct('p1');

    expect(repo.deleteProduct).toHaveBeenCalledWith('p1');
    expect(repo.removeRelatedProductFromProducts).toHaveBeenCalledWith('p1');
  });
});

describe('getAdminProducts', () => {
  it('returns the admin list including stock quantities', async () => {
    vi.mocked(repo.listAdminProducts).mockResolvedValue([{ ...productRecord, stockQuantity: 7 }]);

    const products = await getAdminProducts();

    expect(repo.listAdminProducts).toHaveBeenCalled();
    expect(products[0].stockQuantity).toBe(7);
  });
});

describe('getAdminProduct', () => {
  it('returns the admin product including its stock quantity', async () => {
    vi.mocked(repo.getAdminProductById).mockResolvedValue({ ...productRecord, stockQuantity: 4 });

    const product = await getAdminProduct('p1');

    expect(repo.getAdminProductById).toHaveBeenCalledWith('p1');
    expect(product.stockQuantity).toBe(4);
  });

  it('throws NOT_FOUND when the product does not exist', async () => {
    vi.mocked(repo.getAdminProductById).mockResolvedValue(null);

    await expect(getAdminProduct('missing')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('getStorefrontCatalogFromQuery', () => {
  it('validates and forwards parsed filters to the catalog query', async () => {
    vi.mocked(repo.findCategoriesBySlugs).mockResolvedValue([categoryRecord]);
    vi.mocked(repo.findCollectionsBySlugs).mockResolvedValue([categoryRecord]);

    const result = await getStorefrontCatalogFromQuery({
      category: 'tote-bags, shoulder-bags',
      collection: ['summer'],
      q: ' bag ',
      minPrice: '100',
      maxPrice: '100000',
      sort: 'price-asc',
    });

    expect(repo.findCategoriesBySlugs).toHaveBeenCalledWith(['tote-bags', 'shoulder-bags']);
    expect(repo.findCollectionsBySlugs).toHaveBeenCalledWith(['summer']);
    expect(repo.listProducts).toHaveBeenCalledWith(
      expect.objectContaining({
        statuses: expect.arrayContaining(['published', 'out_of_stock', 'coming_soon']),
        categoryIds: ['c1'],
        collectionIds: ['c1'],
        q: 'bag',
        minPrice: 100,
        maxPrice: 100000,
        sort: 'price-asc',
      }),
    );
    expect(result.products).toEqual([]);
  });

  it('rejects an invalid sort', async () => {
    await expect(getStorefrontCatalogFromQuery({ sort: 'popular' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(repo.listProducts).not.toHaveBeenCalled();
  });

  it('rejects invalid or out-of-range price filters', async () => {
    await expect(
      getStorefrontCatalogFromQuery({ minPrice: '600', maxPrice: '500' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(getStorefrontCatalogFromQuery({ minPrice: '-1' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    await expect(getStorefrontCatalogFromQuery({ minPrice: '99' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    await expect(getStorefrontCatalogFromQuery({ maxPrice: '100001' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(repo.listProducts).not.toHaveBeenCalled();
  });
});

describe('getStorefrontProductPage', () => {
  const published = {
    ...productRecord,
    status: 'published' as const,
    name: 'The Arch Bag',
    slug: 'the-arch-bag',
    relatedProducts: ['p2'],
  };

  it('loads only the product and targeted colour, related and featured candidates', async () => {
    const colour = { ...productRecord, id: 'p3', slug: 'arch-red', name: ' the arch bag ', status: 'published' as const };
    const related = { ...productRecord, id: 'p2', slug: 'other-bag', name: 'Other Bag', status: 'published' as const };
    const featured = { ...productRecord, id: 'p4', slug: 'fav-bag', name: 'Fav Bag', status: 'published' as const, featured: true };
    const featuredSameName = { ...colour, id: 'p5', featured: true };
    vi.mocked(repo.findProductBySlug).mockResolvedValue(published);
    vi.mocked(repo.listProductPageCandidates).mockResolvedValue([
      published,
      colour,
      related,
      featured,
      featuredSameName,
    ]);

    const result = await getStorefrontProductPage('the-arch-bag');

    expect(repo.findProductBySlug).toHaveBeenCalledWith('the-arch-bag');
    expect(repo.listProductPageCandidates).toHaveBeenCalledWith({
      name: 'The Arch Bag',
      relatedIds: ['p2'],
    });
    expect(repo.attachProductImageAssets).toHaveBeenCalledTimes(1);
    expect(repo.getProductBySlug).not.toHaveBeenCalled();
    expect(repo.listProducts).not.toHaveBeenCalled();
    expect(result?.product.id).toBe('p1');
    expect(result?.colours.map((p) => p.id)).toEqual(['p1', 'p3', 'p5']);
    expect(result?.related.map((p) => p.id)).toEqual(['p2']);
    expect(result?.favourites.map((p) => p.id)).toEqual(['p4']);
  });

  it('returns null for missing or hidden products without loading candidates', async () => {
    await expect(getStorefrontProductPage('missing')).resolves.toBeNull();
    expect(repo.listProductPageCandidates).not.toHaveBeenCalled();

    vi.mocked(repo.findProductBySlug).mockResolvedValue({ ...published, status: 'draft' });
    await expect(getStorefrontProductPage('draft')).resolves.toBeNull();
    expect(repo.listProductPageCandidates).not.toHaveBeenCalled();
  });
});

describe('getStorefrontProductBySlug', () => {
  it('returns visible products including out of stock and coming soon', async () => {
    vi.mocked(repo.getProductBySlug).mockResolvedValue({
      ...productRecord,
      status: 'out_of_stock',
    });

    await expect(getStorefrontProductBySlug('the-arch-bag')).resolves.toMatchObject({
      status: 'out_of_stock',
    });

    vi.mocked(repo.getProductBySlug).mockResolvedValue({
      ...productRecord,
      status: 'coming_soon',
    });
    await expect(getStorefrontProductBySlug('the-arch-bag')).resolves.toMatchObject({
      status: 'coming_soon',
    });
  });

  it('hides draft and archived products from shoppers', async () => {
    vi.mocked(repo.getProductBySlug).mockResolvedValue({ ...productRecord, status: 'draft' });
    await expect(getStorefrontProductBySlug('the-arch-bag')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });

    vi.mocked(repo.getProductBySlug).mockResolvedValue({ ...productRecord, status: 'archived' });
    await expect(getStorefrontProductBySlug('the-arch-bag')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});

describe('getRelatedProducts', () => {
  it('returns only configured related products in the selected order', async () => {
    const first = { ...productRecord, id: 'p2', slug: 'first' };
    const second = { ...productRecord, id: 'p3', slug: 'second' };
    vi.mocked(repo.listVisibleProductsByIds).mockResolvedValue([second, first]);

    const result = await getRelatedProducts({
      ...productRecord,
      relatedProducts: ['p2', 'p3'],
    });

    expect(repo.listVisibleProductsByIds).toHaveBeenCalledWith(['p2', 'p3']);
    expect(result.map((product) => product.id)).toEqual(['p2', 'p3']);
  });

  it('returns no related products when none are configured', async () => {
    await expect(getRelatedProducts(productRecord)).resolves.toEqual([]);
    expect(repo.listVisibleProductsByIds).not.toHaveBeenCalled();
  });
});

describe('getStorefrontProducts', () => {
  it('lists visible products without taxonomy or count queries', async () => {
    vi.mocked(repo.listProducts).mockResolvedValue([productRecord]);

    const result = await getStorefrontProducts();

    expect(repo.listProducts).toHaveBeenCalledWith({
      statuses: expect.arrayContaining(['published', 'out_of_stock', 'coming_soon']),
    });
    expect(repo.listCategories).not.toHaveBeenCalled();
    expect(repo.listCollections).not.toHaveBeenCalled();
    expect(repo.countActiveProductsByCategory).not.toHaveBeenCalled();
    expect(repo.countActiveProductsByCollection).not.toHaveBeenCalled();
    expect(result).toEqual([productRecord]);
  });
});



describe('getStorefrontCatalog', () => {
  it('shows only featured products for the featured sort', async () => {
    await getStorefrontCatalog({ sort: 'featured' });

    expect(repo.listProducts).toHaveBeenCalledWith(
      expect.objectContaining({ sort: 'featured', featured: true }),
    );
  });

  it('defaults to relevance without restricting featured products', async () => {
    await getStorefrontCatalog({});

    expect(repo.listProducts).toHaveBeenCalledWith(
      expect.objectContaining({ sort: 'relevance', featured: undefined }),
    );
  });

  it('does not restrict other sorts to featured products', async () => {
    await getStorefrontCatalog({ sort: 'newest' });

    const query = vi.mocked(repo.listProducts).mock.calls[0][0];
    expect(query?.sort).toBe('newest');
    expect(query?.featured).toBeUndefined();
  });

  it('sorts discount results by highest discount percentage first', async () => {
    const noDiscount = {
      ...productRecord,
      id: 'p3',
      slug: 'no-discount',
      price: 80,
      compareAtPrice: null,
      createdAt: '2026-01-03T00:00:00.000Z',
    };
    const lowDiscount = {
      ...productRecord,
      id: 'p1',
      slug: 'low-discount',
      price: 90,
      compareAtPrice: 100,
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    const highDiscount = {
      ...productRecord,
      id: 'p2',
      slug: 'high-discount',
      price: 60,
      compareAtPrice: 100,
      createdAt: '2025-12-01T00:00:00.000Z',
    };
    vi.mocked(repo.listProducts).mockResolvedValue([noDiscount, lowDiscount, highDiscount]);

    const result = await getStorefrontCatalog({ sort: 'discount' });

    expect(result.products.map((product) => product.id)).toEqual(['p2', 'p1', 'p3']);
  });
});
