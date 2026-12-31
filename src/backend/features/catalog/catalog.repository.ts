import mongoose from 'mongoose';
import { getMongoConnection } from '@/backend/integrations/database/connection';
import {
  LEGACY_PRODUCT_STATUSES,
  PRODUCT_STATUSES,
  PURCHASABLE_PRODUCT_STATUSES,
  VISIBLE_PRODUCT_STATUSES,
  type ProductStatus,
} from '@/common/product-status';
import CategoryModel, { type ICategory } from '@/backend/integrations/database/models/Category';
import CollectionModel, { type ICollection } from '@/backend/integrations/database/models/Collection';
import ProductModel, { type IProduct } from '@/backend/integrations/database/models/Product';
import { listMediaAssetsByUrls } from '@/backend/features/media/media.repository';
import { isGstMaterialKey, type GstMaterialKey } from '@/common/gst/gst-material-mappings';
import type { ImageAsset } from '@/common/media';
import {
  isDimensionUnit,
  isKeyFeatureIconKey,
  type ProductDimensions,
  type ProductKeyFeature,
} from '@/common/product-features';
import type {
  ActiveProductRecord,
  AdminProductRecord,
  CategoryRecord,
  CollectionRecord,
  ProductColor,
  ProductFaq,
  ProductRecord,
  ProductSpecification,
  StorefrontSort,
} from './catalog.types';

/**
 * Persistence for the catalog feature. Every function awaits the shared
 * Mongoose connection before touching a model (models buffer silently otherwise).
 */

type DocWithId<T> = T & { _id: { toString(): string } };

export interface CategoryData {
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  isActive?: boolean;
}

export interface ProductData {
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  images: string[];
  hoverImage?: string | null;
  lifestyleImage?: string | null;
  cutoutImage?: string | null;
  pouchImage?: string | null;
  categories: string[];
  collections: string[];
  status: ProductStatus;
  featured: boolean;
  materialInfo?: string;
  manufacturingInfo?: string;
  primaryMaterial?: GstMaterialKey | null;
  color?: ProductColor | null;
  stockQuantity?: number;
  keyFeatures?: ProductKeyFeature[];
  dimensions?: ProductDimensions | null;
  specifications?: ProductSpecification[];
  whatsIncluded?: string[];
  deliveryInfo?: string;
  returnAllowed?: boolean;
  returnPeriodDays?: number | null;
  exchangeAllowed?: boolean;
  exchangePeriodDays?: number | null;
  warrantyInfo?: string;
  faqs?: ProductFaq[];
  hsnCode?: string | null;
  gstRatePercent?: number | null;
  relatedProducts?: string[];
}

const VISIBLE_STATUS_VALUES = [...VISIBLE_PRODUCT_STATUSES, ...LEGACY_PRODUCT_STATUSES];
const PURCHASABLE_STATUS_VALUES = [...PURCHASABLE_PRODUCT_STATUSES, ...LEGACY_PRODUCT_STATUSES];

function normalizeProductStatus(status: string): ProductStatus {
  if ((LEGACY_PRODUCT_STATUSES as readonly string[]).includes(status)) return 'published';
  return (PRODUCT_STATUSES as readonly string[]).includes(status) ? (status as ProductStatus) : 'draft';
}

export interface ProductQuery {
  status?: ProductStatus;
  statuses?: readonly string[];
  categoryIds?: string[];
  collectionIds?: string[];
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  featured?: boolean;
  sort?: StorefrontSort;
  excludeId?: string;
  limit?: number;
}

function toCategoryRecord(doc: DocWithId<ICategory>): CategoryRecord {
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    description: doc.description ?? '',
    imageUrl: doc.imageUrl ?? '',
    isActive: doc.isActive,
    createdAt: doc.createdAt?.toISOString() ?? '',
    updatedAt: doc.updatedAt?.toISOString() ?? '',
  };
}

function toCollectionRecord(doc: DocWithId<ICollection>): CollectionRecord {
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    description: doc.description ?? '',
    imageUrl: doc.imageUrl ?? '',
    isActive: doc.isActive,
    createdAt: doc.createdAt?.toISOString() ?? '',
    updatedAt: doc.updatedAt?.toISOString() ?? '',
  };
}

type PopulatedProduct = DocWithId<IProduct> & {
  categories: DocWithId<ICategory>[];
  collections: DocWithId<ICollection>[];
};

function normalizeKeyFeatures(value: unknown): ProductKeyFeature[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (typeof entry === 'string') {
      const text = entry.trim();
      if (!text) return [];
      const colon = text.indexOf(':');
      return [
        {
          icon: null,
          title: colon < 0 ? text : text.slice(0, colon).trim(),
          info: colon < 0 ? '' : text.slice(colon + 1).trim(),
        },
      ];
    }
    if (!entry || typeof entry !== 'object') return [];
    const raw = entry as { text?: unknown; title?: unknown; info?: unknown; icon?: unknown };
    const icon = isKeyFeatureIconKey(raw.icon) ? raw.icon : null;
    if (typeof raw.title === 'string') {
      const title = raw.title.trim();
      if (!title) return [];
      return [{ icon, title, info: typeof raw.info === 'string' ? raw.info.trim() : '' }];
    }
    if (typeof raw.text === 'string') {
      const text = raw.text.trim();
      if (!text) return [];
      const colon = text.indexOf(':');
      return [
        {
          icon,
          title: colon < 0 ? text : text.slice(0, colon).trim(),
          info: colon < 0 ? '' : text.slice(colon + 1).trim(),
        },
      ];
    }
    return [];
  });
}

function normalizeDimensions(value: unknown): ProductDimensions | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as { unit?: unknown; length?: unknown; width?: unknown; height?: unknown };
  const length = Number(raw.length);
  const width = Number(raw.width);
  const height = Number(raw.height);
  if (![length, width, height].every((n) => Number.isFinite(n) && n > 0)) return null;
  return {
    unit: isDimensionUnit(raw.unit) ? raw.unit : 'cm',
    length,
    width,
    height,
  };
}

function toProductRecord(doc: PopulatedProduct): ProductRecord {
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
    price: doc.price,
    compareAtPrice: doc.compareAtPrice ?? null,
    images: doc.images ?? [],
    hoverImage: doc.hoverImage ?? null,
    lifestyleImage: doc.lifestyleImage ?? null,
    cutoutImage: doc.cutoutImage ?? null,
    pouchImage: doc.pouchImage ?? null,
    categories: (doc.categories ?? []).map(toCategoryRecord),
    collections: (doc.collections ?? []).map(toCollectionRecord),
    status: normalizeProductStatus(doc.status),
    featured: doc.featured,
    materialInfo: doc.materialInfo ?? '',
    manufacturingInfo: doc.manufacturingInfo ?? '',
    primaryMaterial: isGstMaterialKey(doc.primaryMaterial) ? doc.primaryMaterial : null,
    color: doc.color ? { name: doc.color.name, hex: doc.color.hex } : null,
    keyFeatures: normalizeKeyFeatures(doc.keyFeatures),
    dimensions: normalizeDimensions(doc.dimensions),
    specifications: (doc.specifications ?? []).map((specification) => ({
      label: specification.label,
      value: specification.value,
    })),
    whatsIncluded: doc.whatsIncluded ?? [],
    deliveryInfo: doc.deliveryInfo ?? '',
    returnAllowed: doc.returnAllowed ?? false,
    returnPeriodDays: doc.returnPeriodDays ?? null,
    exchangeAllowed: doc.exchangeAllowed ?? false,
    exchangePeriodDays: doc.exchangePeriodDays ?? null,
    warrantyInfo: doc.warrantyInfo ?? '',
    faqs: (doc.faqs ?? []).map((faq) => ({
      question: faq.question,
      answer: faq.answer,
    })),
    hsnCode: doc.hsnCode ?? null,
    gstRatePercent: doc.gstRatePercent ?? null,
    relatedProducts: (doc.relatedProducts ?? []).map((relatedId) => relatedId.toString()),
    createdAt: doc.createdAt?.toISOString() ?? '',
    updatedAt: doc.updatedAt?.toISOString() ?? '',
  };
}

/** Admin product record adds the internal-only stock count (never on storefront). */
function toAdminProductRecord(doc: PopulatedProduct): AdminProductRecord {
  return {
    ...toProductRecord(doc),
    stockQuantity: doc.stockQuantity ?? 0,
  };
}

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function attachProductImageAssets<T extends { images: string[] }>(
  products: T[],
): Promise<(T & { imageAssets: ImageAsset[] })[]> {
  const urls = [...new Set(products.flatMap((product) => product.images))];
  if (urls.length === 0) {
    return products.map((product) => ({ ...product, imageAssets: [] }));
  }
  const assets = await listMediaAssetsByUrls(urls);
  const byUrl = new Map(assets.map((asset) => [asset.originalUrl, asset]));
  return products.map((product) => ({
    ...product,
    imageAssets: product.images
      .map((url) => byUrl.get(url))
      .filter((asset): asset is ImageAsset => asset !== undefined),
  }));
}

async function attachTaxonomyImageAssets<T extends { imageUrl: string }>(
  records: T[],
): Promise<(T & { imageAsset: ImageAsset | null })[]> {
  const urls = [...new Set(records.map((record) => record.imageUrl).filter(Boolean))];
  if (urls.length === 0) {
    return records.map((record) => ({ ...record, imageAsset: null }));
  }
  const assets = await listMediaAssetsByUrls(urls);
  const byUrl = new Map(assets.map((asset) => [asset.originalUrl, asset]));
  return records.map((record) => ({
    ...record,
    imageAsset: record.imageUrl ? byUrl.get(record.imageUrl) ?? null : null,
  }));
}

function sortObject(sort?: StorefrontSort): Record<string, 1 | -1> | undefined {
  switch (sort) {
    case 'price-asc':
      return { price: 1 };
    case 'price-desc':
      return { price: -1 };
    case 'newest':
      return { createdAt: -1 };
    case 'discount':
      return { createdAt: -1 };
    case 'featured':
      return { featured: -1, createdAt: -1 };
    case 'relevance':
    default:
      return undefined;
  }
}

// ─── Categories ────────────────────────────────────────────────────────────

export async function listCategories(options: { includeInactive?: boolean } = {}): Promise<CategoryRecord[]> {
  await getMongoConnection();
  const filter = options.includeInactive ? {} : { isActive: true };
  const docs = await CategoryModel.find(filter).sort({ name: 1 }).exec();
  return attachTaxonomyImageAssets(docs.map((doc) => toCategoryRecord(doc as unknown as DocWithId<ICategory>)));
}

export async function getCategoryById(id: string): Promise<CategoryRecord | null> {
  await getMongoConnection();
  const doc = await CategoryModel.findById(id).exec();
  if (!doc) return null;
  return (await attachTaxonomyImageAssets([toCategoryRecord(doc as unknown as DocWithId<ICategory>)]))[0];
}

export async function findCategoriesBySlugs(slugs: string[]): Promise<CategoryRecord[]> {
  if (slugs.length === 0) return [];
  await getMongoConnection();
  const docs = await CategoryModel.find({ slug: { $in: slugs } }).exec();
  return attachTaxonomyImageAssets(docs.map((doc) => toCategoryRecord(doc as unknown as DocWithId<ICategory>)));
}

export async function categorySlugExists(slug: string, excludeId?: string): Promise<boolean> {
  await getMongoConnection();
  const filter: Record<string, unknown> = { slug };
  if (excludeId) filter._id = { $ne: excludeId };
  const doc = await CategoryModel.findOne(filter).select('_id').exec();
  return Boolean(doc);
}

export async function createCategory(data: CategoryData): Promise<CategoryRecord> {
  await getMongoConnection();
  const doc = await CategoryModel.create(data);
  const record = toCategoryRecord(doc as unknown as DocWithId<ICategory>);
  return (await attachTaxonomyImageAssets([record]))[0];
}

export async function updateCategory(id: string, data: Partial<CategoryData>): Promise<CategoryRecord | null> {
  await getMongoConnection();
  const doc = await CategoryModel.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true }).exec();
  if (!doc) return null;
  const record = toCategoryRecord(doc as unknown as DocWithId<ICategory>);
  return (await attachTaxonomyImageAssets([record]))[0];
}

export async function deleteCategory(id: string): Promise<boolean> {
  await getMongoConnection();
  const result = await CategoryModel.deleteOne({ _id: id }).exec();
  return result.deletedCount > 0;
}

// ─── Collections ───────────────────────────────────────────────────────────

export async function listCollections(options: { includeInactive?: boolean } = {}): Promise<CollectionRecord[]> {
  await getMongoConnection();
  const filter = options.includeInactive ? {} : { isActive: true };
  const docs = await CollectionModel.find(filter).sort({ name: 1 }).exec();
  return attachTaxonomyImageAssets(docs.map((doc) => toCollectionRecord(doc as unknown as DocWithId<ICollection>)));
}

export async function getCollectionById(id: string): Promise<CollectionRecord | null> {
  await getMongoConnection();
  const doc = await CollectionModel.findById(id).exec();
  if (!doc) return null;
  return (await attachTaxonomyImageAssets([toCollectionRecord(doc as unknown as DocWithId<ICollection>)]))[0];
}

export async function findCollectionsBySlugs(slugs: string[]): Promise<CollectionRecord[]> {
  if (slugs.length === 0) return [];
  await getMongoConnection();
  const docs = await CollectionModel.find({ slug: { $in: slugs } }).exec();
  return attachTaxonomyImageAssets(docs.map((doc) => toCollectionRecord(doc as unknown as DocWithId<ICollection>)));
}

export async function collectionSlugExists(slug: string, excludeId?: string): Promise<boolean> {
  await getMongoConnection();
  const filter: Record<string, unknown> = { slug };
  if (excludeId) filter._id = { $ne: excludeId };
  const doc = await CollectionModel.findOne(filter).select('_id').exec();
  return Boolean(doc);
}

export async function createCollection(data: CategoryData): Promise<CollectionRecord> {
  await getMongoConnection();
  const doc = await CollectionModel.create(data);
  const record = toCollectionRecord(doc as unknown as DocWithId<ICollection>);
  return (await attachTaxonomyImageAssets([record]))[0];
}

export async function updateCollection(id: string, data: Partial<CategoryData>): Promise<CollectionRecord | null> {
  await getMongoConnection();
  const doc = await CollectionModel.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true }).exec();
  if (!doc) return null;
  const record = toCollectionRecord(doc as unknown as DocWithId<ICollection>);
  return (await attachTaxonomyImageAssets([record]))[0];
}

export async function deleteCollection(id: string): Promise<boolean> {
  await getMongoConnection();
  const result = await CollectionModel.deleteOne({ _id: id }).exec();
  return result.deletedCount > 0;
}

// ─── Products ──────────────────────────────────────────────────────────────

export async function listProducts(query: ProductQuery = {}): Promise<ProductRecord[]> {
  await getMongoConnection();
  const filter: Record<string, unknown> = {};

  if (query.status) filter.status = query.status;
  else if (query.statuses?.length) filter.status = { $in: [...query.statuses] };
  if (query.categoryIds?.length) filter.categories = { $in: query.categoryIds };
  if (query.collectionIds?.length) filter.collections = { $in: query.collectionIds };
  if (query.featured !== undefined) filter.featured = query.featured;
  if (query.excludeId) filter._id = { $ne: query.excludeId };
  if (query.q) {
    filter.$or = [
      { name: { $regex: query.q, $options: 'i' } },
      { description: { $regex: query.q, $options: 'i' } },
    ];
  }
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const priceFilter: { $gte?: number; $lte?: number } = {};
    if (query.minPrice !== undefined) priceFilter.$gte = query.minPrice;
    if (query.maxPrice !== undefined) priceFilter.$lte = query.maxPrice;
    filter.price = priceFilter;
  }

  const sort = sortObject(query.sort);
  let findQuery = ProductModel.find(filter).populate('categories collections');
  if (sort) findQuery = findQuery.sort(sort);
  if (query.limit !== undefined) findQuery = findQuery.limit(query.limit);

  const docs = await findQuery.exec();
  return attachProductImageAssets(
    docs.map((doc) => toProductRecord(doc as unknown as PopulatedProduct)),
  );
}

export async function getProductById(id: string): Promise<ProductRecord | null> {
  if (!mongoose.isValidObjectId(id)) return null;
  await getMongoConnection();
  const doc = await ProductModel.findById(id).populate('categories collections').exec();
  if (!doc) return null;
  const [product] = await attachProductImageAssets([
    toProductRecord(doc as unknown as PopulatedProduct),
  ]);
  return product;
}

export async function getAdminProductById(id: string): Promise<AdminProductRecord | null> {
  if (!mongoose.isValidObjectId(id)) return null;
  await getMongoConnection();
  const doc = await ProductModel.findById(id).populate('categories collections').exec();
  if (!doc) return null;
  const [product] = await attachProductImageAssets([
    toAdminProductRecord(doc as unknown as PopulatedProduct),
  ]);
  return product;
}

export async function findProductBySlug(slug: string): Promise<ProductRecord | null> {
  await getMongoConnection();
  const doc = await ProductModel.findOne({ slug }).populate('categories collections').exec();
  return doc ? toProductRecord(doc as unknown as PopulatedProduct) : null;
}

export async function getProductBySlug(slug: string): Promise<ProductRecord | null> {
  const product = await findProductBySlug(slug);
  if (!product) return null;
  const [hydrated] = await attachProductImageAssets([product]);
  return hydrated;
}

/** Candidates needed around a product page: same-name colours, related ids and featured products. */
export async function listProductPageCandidates(query: {
  name: string;
  relatedIds: string[];
}): Promise<ProductRecord[]> {
  await getMongoConnection();
  const conditions: Record<string, unknown>[] = [
    { name: { $regex: `^\\s*${escapeRegExp(query.name.trim())}\\s*$`, $options: 'i' } },
    { featured: true },
  ];
  if (query.relatedIds.length > 0) conditions.push({ _id: { $in: query.relatedIds } });
  const docs = await ProductModel.find({
    status: { $in: VISIBLE_STATUS_VALUES },
    $or: conditions,
  })
    .select('_id name slug price compareAtPrice images hoverImage status featured color')
    .exec();
  return docs.map((doc) => toProductRecord(doc as unknown as PopulatedProduct));
}

export async function productSlugExists(slug: string, excludeId?: string): Promise<boolean> {
  await getMongoConnection();
  const filter: Record<string, unknown> = { slug };
  if (excludeId) filter._id = { $ne: excludeId };
  const doc = await ProductModel.findOne(filter).select('_id').exec();
  return Boolean(doc);
}

export async function findExistingCategoryIds(ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  await getMongoConnection();
  const docs = await CategoryModel.find({ _id: { $in: ids } }).select('_id').exec();
  return docs.map((doc) => doc._id.toString());
}

export async function findExistingCollectionIds(ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  await getMongoConnection();
  const docs = await CollectionModel.find({ _id: { $in: ids } }).select('_id').exec();
  return docs.map((doc) => doc._id.toString());
}

export async function findExistingProductIds(ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  await getMongoConnection();
  const docs = await ProductModel.find({ _id: { $in: ids } }).select('_id').exec();
  return docs.map((doc) => doc._id.toString());
}

export async function listVisibleProductsByIds(ids: string[]): Promise<ProductRecord[]> {
  if (ids.length === 0) return [];
  await getMongoConnection();
  const docs = await ProductModel.find({
    _id: { $in: ids },
    status: { $in: VISIBLE_STATUS_VALUES },
  })
    .populate('categories collections')
    .exec();
  return attachProductImageAssets(
    docs.map((doc) => toProductRecord(doc as unknown as PopulatedProduct)),
  );
}

export async function createProduct(data: ProductData): Promise<AdminProductRecord> {
  await getMongoConnection();
  const created = await ProductModel.create(data);
  const doc = await ProductModel.findById(created._id).populate('categories collections').exec();
  if (!doc) {
    throw new Error('Failed to load newly created product.');
  }
  const [product] = await attachProductImageAssets([
    toAdminProductRecord(doc as unknown as PopulatedProduct),
  ]);
  return product;
}

export async function updateProduct(id: string, data: Partial<ProductData>): Promise<AdminProductRecord | null> {
  await getMongoConnection();
  const doc = await ProductModel.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true })
    .populate('categories collections')
    .exec();
  if (!doc) return null;
  const [product] = await attachProductImageAssets([
    toAdminProductRecord(doc as unknown as PopulatedProduct),
  ]);
  return product;
}

/** Admin listing including the internal stock count; sorted like the storefront default. */
export async function listAdminProducts(): Promise<AdminProductRecord[]> {
  await getMongoConnection();
  const docs = await ProductModel.find()
    .populate('categories collections')
    .sort({ featured: -1, createdAt: -1 })
    .exec();
  return attachProductImageAssets(
    docs.map((doc) => toAdminProductRecord(doc as unknown as PopulatedProduct)),
  );
}

/** Lean purchasable products by slug, used by order placement to price/stock-check lines. */
export async function getActiveProductsBySlugs(slugs: string[]): Promise<ActiveProductRecord[]> {
  if (slugs.length === 0) return [];
  await getMongoConnection();
  const docs = await ProductModel.find({
    slug: { $in: slugs },
    status: { $in: PURCHASABLE_STATUS_VALUES },
  }).exec();
  return docs.map((doc) => ({
    id: doc._id.toString(),
    slug: doc.slug,
    name: doc.name,
    description: doc.description ?? '',
    price: doc.price,
    image: doc.images?.[0] ?? '',
    hsnCode: doc.hsnCode ?? null,
    gstRatePercent: doc.gstRatePercent ?? null,
    stockQuantity: doc.stockQuantity,
  }));
}

/**
 * Atomically decrement stock for a purchasable product, failing when it would
 * go negative. Returns true when exactly one product was updated.
 */
export async function decrementProductStock(slug: string, quantity: number): Promise<boolean> {
  await getMongoConnection();
  const doc = await ProductModel.findOneAndUpdate(
    {
      slug,
      status: { $in: PURCHASABLE_STATUS_VALUES },
      stockQuantity: { $gte: quantity },
    },
    { $inc: { stockQuantity: -quantity } },
    { new: true },
  ).exec();
  return Boolean(doc);
}

export async function deleteProduct(id: string): Promise<boolean> {
  await getMongoConnection();
  const result = await ProductModel.deleteOne({ _id: id }).exec();
  return result.deletedCount > 0;
}

export async function removeCategoryFromProducts(categoryId: string): Promise<void> {
  await getMongoConnection();
  await ProductModel.updateMany({ categories: categoryId }, { $pull: { categories: categoryId } }).exec();
}

export async function removeCollectionFromProducts(collectionId: string): Promise<void> {
  await getMongoConnection();
  await ProductModel.updateMany({ collections: collectionId }, { $pull: { collections: collectionId } }).exec();
}

export async function removeRelatedProductFromProducts(productId: string): Promise<void> {
  await getMongoConnection();
  await ProductModel.updateMany(
    { relatedProducts: productId },
    { $pull: { relatedProducts: productId } },
  ).exec();
}

export async function countActiveProductsByCategory(): Promise<Record<string, number>> {
  await getMongoConnection();
  const rows = await ProductModel.aggregate<{ _id: unknown; count: number }>([
    { $match: { status: { $in: VISIBLE_STATUS_VALUES } } },
    { $unwind: '$categories' },
    { $group: { _id: '$categories', count: { $sum: 1 } } },
  ]);
  const counts: Record<string, number> = {};
  for (const row of rows) {
    counts[String(row._id)] = row.count;
  }
  return counts;
}

export async function countActiveProductsByCollection(): Promise<Record<string, number>> {
  await getMongoConnection();
  const rows = await ProductModel.aggregate<{ _id: unknown; count: number }>([
    { $match: { status: { $in: VISIBLE_STATUS_VALUES } } },
    { $unwind: '$collections' },
    { $group: { _id: '$collections', count: { $sum: 1 } } },
  ]);
  const counts: Record<string, number> = {};
  for (const row of rows) {
    counts[String(row._id)] = row.count;
  }
  return counts;
}
