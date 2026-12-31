import { cache } from "react";
import { unstable_cache } from "next/cache";
import type { Product, StorefrontSettings, Taxon } from "@/types/storefront";
import {
  STOREFRONT_CATALOG_TAG,
  STOREFRONT_SETTINGS_TAG,
} from "@/backend/cache";
import {
  getStorefrontCategories,
  getStorefrontCollections,
  getStorefrontProductPage,
  getStorefrontProducts,
} from "@/backend/features/catalog/catalog.service";
import type { ProductRecord } from "@/backend/features/catalog/catalog.types";
import { getSavedStorefrontSettings } from "@/backend/features/storefront/storefront.service";
import { isVisible } from "./product";
import { withDefaults } from "./settings";

/**
 * The only file that reads storefront data. Each function maps backend records
 * to plain JSON for the storefront components; nothing else knows where data
 * comes from.
 */

const toTaxon = (taxon: { id: string; name: string; slug: string; isActive?: boolean }): Taxon => ({
  id: taxon.id,
  name: taxon.name,
  slug: taxon.slug,
  isActive: taxon.isActive,
});

function toProduct(p: ProductRecord): Product {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    images: p.images,
    imageAssets: (p.imageAssets ?? []).map((asset) => ({
      id: asset.id,
      originalUrl: asset.originalUrl,
      originalWidth: asset.originalWidth,
      originalHeight: asset.originalHeight,
      variants: asset.variants.map((variant) => ({
        url: variant.url,
        width: variant.width,
        height: variant.height,
      })),
      placeholder: asset.placeholder ?? null,
    })),
    hoverImage: p.hoverImage,
    lifestyleImage: p.lifestyleImage ?? null,
    cutoutImage: p.cutoutImage ?? null,
    pouchImage: p.pouchImage ?? null,
    categories: p.categories.map(toTaxon),
    collections: p.collections.map(toTaxon),
    status: p.status,
    featured: p.featured,
    materialInfo: p.materialInfo,
    manufacturingInfo: p.manufacturingInfo,
    color: p.color,
    keyFeatures: p.keyFeatures,
    dimensions: p.dimensions ?? null,
    specifications: p.specifications,
    whatsIncluded: p.whatsIncluded,
    deliveryInfo: p.deliveryInfo,
    returnAllowed: p.returnAllowed,
    returnPeriodDays: p.returnPeriodDays,
    exchangeAllowed: p.exchangeAllowed,
    exchangePeriodDays: p.exchangePeriodDays,
    warrantyInfo: p.warrantyInfo,
    faqs: p.faqs,
    gstRatePercent: p.gstRatePercent,
    relatedProducts: p.relatedProducts,
    createdAt: p.createdAt,
  };
}

async function loadProducts(): Promise<Product[]> {
  const products = await getStorefrontProducts();
  return products.map(toProduct);
}

async function loadCollections(): Promise<Taxon[]> {
  return (await getStorefrontCollections()).map(toTaxon);
}

async function loadCategories(): Promise<Taxon[]> {
  return (await getStorefrontCategories()).map(toTaxon);
}

async function loadSavedSettings(): Promise<unknown | null> {
  return getSavedStorefrontSettings();
}

const loadCachedSettings = unstable_cache(
  async (): Promise<StorefrontSettings> => withDefaults(await loadSavedSettings()),
  ["storefront-settings"],
  { tags: [STOREFRONT_SETTINGS_TAG] },
);

const loadCachedProducts = unstable_cache(
  async () => (await loadProducts()).filter(isVisible),
  ["storefront-products"],
  { tags: [STOREFRONT_CATALOG_TAG] },
);

const loadCachedCollections = unstable_cache(loadCollections, ["storefront-collections"], {
  tags: [STOREFRONT_CATALOG_TAG],
});

const loadCachedCategories = unstable_cache(loadCategories, ["storefront-categories"], {
  tags: [STOREFRONT_CATALOG_TAG],
});

const loadCachedProductPage = unstable_cache(
  async (slug: string) => {
    const page = await getStorefrontProductPage(slug);
    if (!page) return null;
    return {
      product: toProduct(page.product),
      colours: page.colours.map(toProduct),
      related: page.related.map(toProduct),
      favourites: page.favourites.map(toProduct),
    };
  },
  ["storefront-product-page"],
  { tags: [STOREFRONT_CATALOG_TAG] },
);

export const getSettings = cache((): Promise<StorefrontSettings> => loadCachedSettings());
export const getProducts = cache(() => loadCachedProducts());
export const getCollections = cache(() => loadCachedCollections());
export const getCategories = cache(() => loadCachedCategories());
export const getProductPage = cache((slug: string) => loadCachedProductPage(slug));
