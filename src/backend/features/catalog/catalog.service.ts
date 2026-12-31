import { AppError } from '@/backend/errors';
import {
  LEGACY_PRODUCT_STATUSES,
  VISIBLE_PRODUCT_STATUSES,
  isProductVisible,
} from '@/common/product-status';
import { slugify } from './catalog.slug';
import * as repo from './catalog.repository';
import {
  categoryInputSchema,
  collectionInputSchema,
  formatIssues,
  productCreateSchema,
  productUpdateSchema,
  storefrontCatalogQuerySchema,
  type CategoryInput,
  type CollectionInput,
  type ProductCreateInput,
  type ProductUpdateInput,
  type StorefrontCatalogQuery,
} from './catalog.validation';
import type {
  AdminProductRecord,
  CategoryRecord,
  CollectionRecord,
  ProductColor,
  ProductRecord,
  StorefrontCatalog,
  StorefrontCatalogFilters,
} from './catalog.types';

/**
 * Catalog business rules: validation, slug generation, reference integrity,
 * and storefront faceting. All persistence happens in `catalog.repository`.
 */

const STOREFRONT_STATUS_VALUES = [...VISIBLE_PRODUCT_STATUSES, ...LEGACY_PRODUCT_STATUSES];

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function toSlugList(value?: string | string[]): string[] | undefined {
  const slugs = (Array.isArray(value) ? value : value ? [value] : [])
    .flatMap((entry) => entry.split(','))
    .map((entry) => entry.trim())
    .filter(Boolean);
  return slugs.length ? slugs : undefined;
}

function toStorefrontFilters(query: StorefrontCatalogQuery): StorefrontCatalogFilters {
  return {
    categorySlugs: toSlugList(query.category),
    collectionSlugs: toSlugList(query.collection),
    q: query.q?.trim() || undefined,
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
    sort: query.sort,
  };
}

function discountPercent(product: ProductRecord): number {
  if (!product.compareAtPrice || product.compareAtPrice <= product.price) return 0;
  return (product.compareAtPrice - product.price) / product.compareAtPrice;
}

function sortByDiscount(products: ProductRecord[]): ProductRecord[] {
  return [...products].sort(
    (a, b) => discountPercent(b) - discountPercent(a) || b.createdAt.localeCompare(a.createdAt),
  );
}

async function ensureUniqueCategorySlug(base: string, excludeId?: string): Promise<string> {
  let slug = base;
  let suffix = 2;
  while (await repo.categorySlugExists(slug, excludeId)) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return slug;
}

async function ensureUniqueCollectionSlug(base: string, excludeId?: string): Promise<string> {
  let slug = base;
  let suffix = 2;
  while (await repo.collectionSlugExists(slug, excludeId)) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return slug;
}

async function ensureUniqueProductSlug(base: string, excludeId?: string): Promise<string> {
  let slug = base;
  let suffix = 2;
  while (await repo.productSlugExists(slug, excludeId)) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return slug;
}

function requireProductSlugBase(name: string): string {
  const base = slugify(name);
  if (!base) {
    throw new AppError('VALIDATION_ERROR', 'Name must contain letters or numbers to generate a URL slug.');
  }
  return base;
}

function normalizeSelectedProductImage(
  images: string[],
  selected: string | null | undefined,
  label: string,
): string | null {
  if (!selected) return null;
  if (!images.includes(selected)) {
    throw new AppError('VALIDATION_ERROR', `${label} must be one of the product images.`);
  }
  return selected;
}

function normalizeProductHoverImage(images: string[], hoverImage?: string | null): string | null {
  return normalizeSelectedProductImage(images, hoverImage, 'Hover image');
}

function normalizeProductColor(color: ProductColor): ProductColor {
  const value = color.hex.toLowerCase();
  if (value.length === 4) {
    return { name: color.name, hex: `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}` };
  }
  return { name: color.name, hex: value };
}

// ─── Admin: categories ─────────────────────────────────────────────────────

export async function getAdminCategories(): Promise<CategoryRecord[]> {
  return repo.listCategories({ includeInactive: true });
}

export async function createCategory(input: unknown): Promise<CategoryRecord> {
  const parsed = categoryInputSchema.safeParse(input);
  if (!parsed.success) throw new AppError('VALIDATION_ERROR', formatIssues(parsed.error));

  const data = parsed.data as CategoryInput;
  const slug = await ensureUniqueCategorySlug(slugify(data.name));
  return repo.createCategory({
    name: data.name,
    slug,
    description: data.description ?? '',
    imageUrl: data.imageUrl ?? '',
    isActive: data.isActive ?? true,
  });
}

export async function updateCategory(id: string, input: unknown): Promise<CategoryRecord> {
  const parsed = categoryInputSchema.partial().safeParse(input);
  if (!parsed.success) throw new AppError('VALIDATION_ERROR', formatIssues(parsed.error));

  const existing = await repo.getCategoryById(id);
  if (!existing) throw new AppError('NOT_FOUND', 'Category not found.');

  const data = parsed.data as Partial<CategoryInput>;
  const patch: Record<string, unknown> = {};
  if (data.name !== undefined) {
    patch.name = data.name;
    patch.slug = await ensureUniqueCategorySlug(slugify(data.name), id);
  }
  if (data.description !== undefined) patch.description = data.description;
  if (data.imageUrl !== undefined) patch.imageUrl = data.imageUrl;
  if (data.isActive !== undefined) patch.isActive = data.isActive;

  const updated = await repo.updateCategory(id, patch);
  if (!updated) throw new AppError('NOT_FOUND', 'Category not found.');
  return updated;
}

export async function deleteCategory(id: string): Promise<void> {
  const existing = await repo.getCategoryById(id);
  if (!existing) throw new AppError('NOT_FOUND', 'Category not found.');

  await repo.deleteCategory(id);
  await repo.removeCategoryFromProducts(id);
}

// ─── Admin: collections ────────────────────────────────────────────────────

export async function getAdminCollections(): Promise<CollectionRecord[]> {
  return repo.listCollections({ includeInactive: true });
}

export async function createCollection(input: unknown): Promise<CollectionRecord> {
  const parsed = collectionInputSchema.safeParse(input);
  if (!parsed.success) throw new AppError('VALIDATION_ERROR', formatIssues(parsed.error));

  const data = parsed.data as CollectionInput;
  const slug = await ensureUniqueCollectionSlug(slugify(data.name));
  return repo.createCollection({
    name: data.name,
    slug,
    description: data.description ?? '',
    imageUrl: data.imageUrl ?? '',
    isActive: data.isActive ?? true,
  });
}

export async function updateCollection(id: string, input: unknown): Promise<CollectionRecord> {
  const parsed = collectionInputSchema.partial().safeParse(input);
  if (!parsed.success) throw new AppError('VALIDATION_ERROR', formatIssues(parsed.error));

  const existing = await repo.getCollectionById(id);
  if (!existing) throw new AppError('NOT_FOUND', 'Collection not found.');

  const data = parsed.data as Partial<CollectionInput>;
  const patch: Record<string, unknown> = {};
  if (data.name !== undefined) {
    patch.name = data.name;
    patch.slug = await ensureUniqueCollectionSlug(slugify(data.name), id);
  }
  if (data.description !== undefined) patch.description = data.description;
  if (data.imageUrl !== undefined) patch.imageUrl = data.imageUrl;
  if (data.isActive !== undefined) patch.isActive = data.isActive;

  const updated = await repo.updateCollection(id, patch);
  if (!updated) throw new AppError('NOT_FOUND', 'Collection not found.');
  return updated;
}

export async function deleteCollection(id: string): Promise<void> {
  const existing = await repo.getCollectionById(id);
  if (!existing) throw new AppError('NOT_FOUND', 'Collection not found.');

  await repo.deleteCollection(id);
  await repo.removeCollectionFromProducts(id);
}

// ─── Admin: products ───────────────────────────────────────────────────────

export async function getAdminProducts(): Promise<AdminProductRecord[]> {
  return repo.listAdminProducts();
}

export async function getAdminProduct(id: string): Promise<AdminProductRecord> {
  const product = await repo.getAdminProductById(id);
  if (!product) throw new AppError('NOT_FOUND', 'Product not found.');
  return product;
}

async function assertValidReferences(categoryIds: string[], collectionIds: string[]): Promise<void> {
  const [existingCategories, existingCollections] = await Promise.all([
    repo.findExistingCategoryIds(categoryIds),
    repo.findExistingCollectionIds(collectionIds),
  ]);

  if (existingCategories.length !== categoryIds.length) {
    throw new AppError('VALIDATION_ERROR', 'One or more categories do not exist.');
  }
  if (existingCollections.length !== collectionIds.length) {
    throw new AppError('VALIDATION_ERROR', 'One or more collections do not exist.');
  }
}

async function assertValidRelatedProducts(ids: string[], selfId?: string): Promise<string[]> {
  const uniqueIds = [...new Set(ids)];
  if (selfId && uniqueIds.includes(selfId)) {
    throw new AppError('VALIDATION_ERROR', 'A product cannot be related to itself.');
  }
  const existingIds = await repo.findExistingProductIds(uniqueIds);
  if (existingIds.length !== uniqueIds.length) {
    throw new AppError('VALIDATION_ERROR', 'One or more related products do not exist.');
  }
  return uniqueIds;
}

export async function createProduct(input: unknown): Promise<AdminProductRecord> {
  const parsed = productCreateSchema.safeParse(input);
  if (!parsed.success) throw new AppError('VALIDATION_ERROR', formatIssues(parsed.error));

  const data = parsed.data as ProductCreateInput;
  await assertValidReferences(data.categories, data.collections);
  const relatedProducts = await assertValidRelatedProducts(data.relatedProducts);
  const hoverImage = normalizeProductHoverImage(data.images, data.hoverImage);
  const lifestyleImage = normalizeSelectedProductImage(
    data.images,
    data.lifestyleImage,
    'Lifestyle photo',
  );

  const slug = await ensureUniqueProductSlug(requireProductSlugBase(data.name));
  return repo.createProduct({
    name: data.name,
    slug,
    description: data.description,
    price: data.price,
    compareAtPrice: data.compareAtPrice ?? null,
    images: data.images,
    hoverImage,
    lifestyleImage,
    cutoutImage: data.cutoutImage ?? null,
    pouchImage: data.pouchImage ?? null,
    categories: data.categories,
    collections: data.collections,
    status: data.status,
    featured: data.featured,
    materialInfo: data.materialInfo ?? '',
    manufacturingInfo: data.manufacturingInfo ?? '',
    primaryMaterial: data.primaryMaterial,
    color: data.color ? normalizeProductColor(data.color) : null,
    stockQuantity: data.stockQuantity ?? 0,
    keyFeatures: data.keyFeatures,
    dimensions: data.dimensions ?? null,
    specifications: data.specifications,
    whatsIncluded: data.whatsIncluded,
    deliveryInfo: data.deliveryInfo,
    returnAllowed: data.returnAllowed,
    returnPeriodDays: data.returnPeriodDays,
    exchangeAllowed: data.exchangeAllowed,
    exchangePeriodDays: data.exchangePeriodDays,
    warrantyInfo: data.warrantyInfo,
    faqs: data.faqs,
    hsnCode: data.hsnCode ?? null,
    gstRatePercent: data.gstRatePercent ?? null,
    relatedProducts,
  });
}

export async function updateProduct(id: string, input: unknown): Promise<AdminProductRecord> {
  const parsed = productUpdateSchema.safeParse(input);
  if (!parsed.success) throw new AppError('VALIDATION_ERROR', formatIssues(parsed.error));

  const existing = await repo.getProductById(id);
  if (!existing) throw new AppError('NOT_FOUND', 'Product not found.');

  const data = parsed.data as ProductUpdateInput;
  if (data.categories || data.collections) {
    const categoryIds = data.categories ?? existing.categories.map((c) => c.id);
    const collectionIds = data.collections ?? existing.collections.map((c) => c.id);
    await assertValidReferences(categoryIds, collectionIds);
  }

  let relatedProducts: string[] | undefined;
  if (data.relatedProducts !== undefined) {
    relatedProducts = await assertValidRelatedProducts(data.relatedProducts, id);
  }

  const nextReturnAllowed = data.returnAllowed ?? existing.returnAllowed;
  const nextReturnPeriodDays =
    data.returnPeriodDays !== undefined ? data.returnPeriodDays : existing.returnPeriodDays;
  if (nextReturnAllowed && nextReturnPeriodDays === null) {
    throw new AppError('VALIDATION_ERROR', 'Return period is required when returns are allowed.');
  }
  const nextExchangeAllowed = data.exchangeAllowed ?? existing.exchangeAllowed;
  const nextExchangePeriodDays =
    data.exchangePeriodDays !== undefined ? data.exchangePeriodDays : existing.exchangePeriodDays;
  if (nextExchangeAllowed && nextExchangePeriodDays === null) {
    throw new AppError('VALIDATION_ERROR', 'Exchange period is required when exchanges are allowed.');
  }

  const patch: Record<string, unknown> = {};
  if (data.name !== undefined) {
    patch.name = data.name;
    patch.slug = await ensureUniqueProductSlug(requireProductSlugBase(data.name), id);
  }
  if (data.description !== undefined) patch.description = data.description;
  if (data.price !== undefined) patch.price = data.price;
  if (data.compareAtPrice !== undefined) patch.compareAtPrice = data.compareAtPrice;
  if (data.images !== undefined) patch.images = data.images;
  if (data.hoverImage !== undefined) {
    patch.hoverImage = normalizeProductHoverImage(data.images ?? existing.images, data.hoverImage);
  } else if (
    data.images !== undefined &&
    existing.hoverImage &&
    !data.images.includes(existing.hoverImage)
  ) {
    patch.hoverImage = null;
  }
  if (data.lifestyleImage !== undefined) {
    patch.lifestyleImage = normalizeSelectedProductImage(
      data.images ?? existing.images,
      data.lifestyleImage,
      'Lifestyle photo',
    );
  } else if (
    data.images !== undefined &&
    existing.lifestyleImage &&
    !data.images.includes(existing.lifestyleImage)
  ) {
    patch.lifestyleImage = null;
  }
  if (data.cutoutImage !== undefined) patch.cutoutImage = data.cutoutImage;
  if (data.pouchImage !== undefined) patch.pouchImage = data.pouchImage;
  if (data.categories !== undefined) patch.categories = data.categories;
  if (data.collections !== undefined) patch.collections = data.collections;
  if (data.status !== undefined) patch.status = data.status;
  if (data.featured !== undefined) patch.featured = data.featured;
  if (data.materialInfo !== undefined) patch.materialInfo = data.materialInfo;
  if (data.manufacturingInfo !== undefined) patch.manufacturingInfo = data.manufacturingInfo;
  if (data.primaryMaterial !== undefined) patch.primaryMaterial = data.primaryMaterial;
  if (data.color !== undefined) {
    patch.color = data.color ? normalizeProductColor(data.color) : null;
  }
  if (data.stockQuantity !== undefined) patch.stockQuantity = data.stockQuantity;
  if (data.keyFeatures !== undefined) patch.keyFeatures = data.keyFeatures;
  if (data.dimensions !== undefined) patch.dimensions = data.dimensions;
  if (data.specifications !== undefined) patch.specifications = data.specifications;
  if (data.whatsIncluded !== undefined) patch.whatsIncluded = data.whatsIncluded;
  if (data.deliveryInfo !== undefined) patch.deliveryInfo = data.deliveryInfo;
  if (data.returnAllowed !== undefined) patch.returnAllowed = data.returnAllowed;
  if (data.returnPeriodDays !== undefined) patch.returnPeriodDays = data.returnPeriodDays;
  if (data.exchangeAllowed !== undefined) patch.exchangeAllowed = data.exchangeAllowed;
  if (data.exchangePeriodDays !== undefined) patch.exchangePeriodDays = data.exchangePeriodDays;
  if (data.warrantyInfo !== undefined) patch.warrantyInfo = data.warrantyInfo;
  if (data.faqs !== undefined) patch.faqs = data.faqs;
  if (data.hsnCode !== undefined) patch.hsnCode = data.hsnCode;
  if (data.gstRatePercent !== undefined) patch.gstRatePercent = data.gstRatePercent;
  if (relatedProducts !== undefined) patch.relatedProducts = relatedProducts;

  const updated = await repo.updateProduct(id, patch);
  if (!updated) throw new AppError('NOT_FOUND', 'Product not found.');
  return updated;
}

export async function deleteProduct(id: string): Promise<void> {
  const existing = await repo.getProductById(id);
  if (!existing) throw new AppError('NOT_FOUND', 'Product not found.');
  await repo.deleteProduct(id);
  await repo.removeRelatedProductFromProducts(id);
}

// ─── Storefront ────────────────────────────────────────────────────────────

export async function getStorefrontCategories(): Promise<CategoryRecord[]> {
  return repo.listCategories();
}

export async function getStorefrontCollections(): Promise<CollectionRecord[]> {
  return repo.listCollections();
}

export async function getStorefrontCategoriesWithCounts(): Promise<{
  categories: CategoryRecord[];
  counts: Record<string, number>;
}> {
  const [categories, counts] = await Promise.all([
    repo.listCategories(),
    repo.countActiveProductsByCategory(),
  ]);
  return { categories, counts };
}

export async function getStorefrontCollectionsWithCounts(): Promise<{
  collections: CollectionRecord[];
  counts: Record<string, number>;
}> {
  const [collections, counts] = await Promise.all([
    repo.listCollections(),
    repo.countActiveProductsByCollection(),
  ]);
  return { collections, counts };
}

/** Visible storefront products only, without taxonomy or count queries. */
export async function getStorefrontProducts(): Promise<ProductRecord[]> {
  return repo.listProducts({ statuses: STOREFRONT_STATUS_VALUES });
}

export async function getStorefrontCatalogFromQuery(input: unknown): Promise<StorefrontCatalog> {
  const parsed = storefrontCatalogQuerySchema.safeParse(input);
  if (!parsed.success) throw new AppError('VALIDATION_ERROR', formatIssues(parsed.error));
  return getStorefrontCatalog(toStorefrontFilters(parsed.data));
}

export async function getStorefrontCatalog(filters: StorefrontCatalogFilters): Promise<StorefrontCatalog> {
  const [categories, collections, categoryCounts, collectionCounts] = await Promise.all([
    repo.listCategories(),
    repo.listCollections(),
    repo.countActiveProductsByCategory(),
    repo.countActiveProductsByCollection(),
  ]);

  const categoryIds = filters.categorySlugs?.length
    ? (await repo.findCategoriesBySlugs(filters.categorySlugs)).map((c) => c.id)
    : undefined;
  const collectionIds = filters.collectionSlugs?.length
    ? (await repo.findCollectionsBySlugs(filters.collectionSlugs)).map((c) => c.id)
    : undefined;

  // A requested slug that matches nothing must yield no products, not all of them.
  if (
    (categoryIds !== undefined && categoryIds.length === 0) ||
    (collectionIds !== undefined && collectionIds.length === 0)
  ) {
    return { products: [], categories, collections, categoryCounts, collectionCounts };
  }

  const sort = filters.sort ?? 'relevance';
  const products = await repo.listProducts({
    statuses: STOREFRONT_STATUS_VALUES,
    categoryIds,
    collectionIds,
    q: filters.q ? escapeRegExp(filters.q.trim()) : undefined,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    featured: sort === 'featured' ? true : undefined,
    sort,
  });

  return {
    products: filters.sort === 'discount' ? sortByDiscount(products) : products,
    categories,
    collections,
    categoryCounts,
    collectionCounts,
  };
}

export async function getStorefrontProductBySlug(slug: string): Promise<ProductRecord> {
  const product = await repo.getProductBySlug(slug);
  if (!product || !isProductVisible(product.status)) {
    throw new AppError('NOT_FOUND', 'Product not found.');
  }
  return product;
}

export interface StorefrontProductPageData {
  product: ProductRecord;
  colours: ProductRecord[];
  related: ProductRecord[];
  favourites: ProductRecord[];
}

/** Loads one product plus only the candidate products needed to build its page. */
export async function getStorefrontProductPage(slug: string): Promise<StorefrontProductPageData | null> {
  const product = await repo.findProductBySlug(slug);
  if (!product || !isProductVisible(product.status)) return null;

  const relatedIds = (product.relatedProducts ?? []).filter((id) => id !== product.id);
  const candidates = await repo.listProductPageCandidates({ name: product.name, relatedIds });
  const same = (p: ProductRecord) => p.name.trim().toLowerCase() === product.name.trim().toLowerCase();
  const byId = new Map(candidates.map((p) => [p.id, p]));
  const related = relatedIds.flatMap((id) => {
    const match = byId.get(id);
    return match && !same(match) ? [match] : [];
  });
  const shown = new Set([product.id, ...related.map((p) => p.id)]);
  const colours = candidates.filter(same);
  const favourites = candidates.filter((p) => p.featured && !shown.has(p.id) && !same(p)).slice(0, 4);

  const hydrated = await repo.attachProductImageAssets([product, ...related, ...favourites]);
  return {
    product: hydrated[0],
    colours,
    related: hydrated.slice(1, 1 + related.length),
    favourites: hydrated.slice(1 + related.length),
  };
}

export async function getRelatedProducts(
  product: ProductRecord,
  limit?: number,
): Promise<ProductRecord[]> {
  const relatedIds = (product.relatedProducts ?? []).filter((id) => id !== product.id);
  if (relatedIds.length === 0) return [];

  const related = await repo.listVisibleProductsByIds(relatedIds);
  const byId = new Map(related.map((entry) => [entry.id, entry]));
  const ordered = relatedIds.flatMap((id) => {
    const match = byId.get(id);
    return match ? [match] : [];
  });

  return limit !== undefined ? ordered.slice(0, limit) : ordered;
}
