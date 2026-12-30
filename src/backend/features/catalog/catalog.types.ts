import type { GstMaterialKey } from '@/common/gst/gst-material-mappings';
import type { ImageAsset } from '@/common/media';
import type { ProductDimensions, ProductKeyFeature } from '@/common/product-features';
import type { ProductStatus } from '@/common/product-status';

/** Shared response contracts for the catalog feature (categories, collections, products). */
export type { ProductStatus };

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CollectionRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  imageAsset?: ImageAsset | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductColor {
  name: string;
  hex: string;
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface ProductFaq {
  question: string;
  answer: string;
}

export interface ProductRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  images: string[];
  imageAssets?: ImageAsset[];
  hoverImage: string | null;
  lifestyleImage?: string | null;
  cutoutImage?: string | null;
  pouchImage?: string | null;
  categories: CategoryRecord[];
  collections: CollectionRecord[];
  status: ProductStatus;
  featured: boolean;
  materialInfo: string;
  manufacturingInfo: string;
  primaryMaterial: GstMaterialKey | null;
  color: ProductColor | null;
  keyFeatures: ProductKeyFeature[];
  dimensions?: ProductDimensions | null;
  specifications: ProductSpecification[];
  whatsIncluded: string[];
  deliveryInfo: string;
  returnAllowed: boolean;
  returnPeriodDays: number | null;
  exchangeAllowed: boolean;
  exchangePeriodDays: number | null;
  warrantyInfo: string;
  faqs: ProductFaq[];
  hsnCode: string | null;
  gstRatePercent: number | null;
  relatedProducts: string[];
  createdAt: string;
  updatedAt: string;
}

/** Admin-only product shape that additionally exposes the internal stock count. */
export interface AdminProductRecord extends ProductRecord {
  stockQuantity: number;
}

/** Lean, active-product shape used to price and stock-check order line items. */
export interface ActiveProductRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  image: string;
  hsnCode: string | null;
  gstRatePercent: number | null;
  stockQuantity?: number;
}

/** Faceted storefront result returned by `getStorefrontCatalog`. */
export interface StorefrontCatalog {
  products: ProductRecord[];
  categories: CategoryRecord[];
  collections: CollectionRecord[];
  categoryCounts: Record<string, number>;
  collectionCounts: Record<string, number>;
}

export const STOREFRONT_SORTS = [
  'relevance',
  'featured',
  'newest',
  'price-asc',
  'price-desc',
  'discount',
] as const;
export type StorefrontSort = (typeof STOREFRONT_SORTS)[number];

export interface StorefrontCatalogFilters {
  categorySlugs?: string[];
  collectionSlugs?: string[];
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: StorefrontSort;
}
