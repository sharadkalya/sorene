import { cache } from "react";
import type { Product, StorefrontSettings, Taxon } from "@/types/storefront";
import {
  getStorefrontCategories,
  getStorefrontCollections,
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

/** Ids of related products, in the order chosen in admin. */
const relatedIds = (p: Product) => p.relatedProducts || [];

export const getSettings = cache(async (): Promise<StorefrontSettings> => withDefaults(await loadSavedSettings()));
export const getProducts = cache(async () => (await loadProducts()).filter(isVisible));
export const getCollections = cache(loadCollections);
export const getCategories = cache(loadCategories);

export const getProductPage = cache(async (slug: string) => {
  const all = await getProducts();
  const product = all.find((p) => p.slug === slug);
  if (!product) return null;
  const same = (p: Product) => p.name.trim().toLowerCase() === product.name.trim().toLowerCase();
  const related = relatedIds(product).flatMap((id) => all.find((p) => p.id === id && !same(p)) || []);
  const shown = new Set([product.id, ...related.map((p) => p.id)]);
  return {
    product,
    colours: all.filter(same),
    related,
    favourites: all.filter((p) => p.featured && !shown.has(p.id) && !same(p)).slice(0, 4),
  };
});
