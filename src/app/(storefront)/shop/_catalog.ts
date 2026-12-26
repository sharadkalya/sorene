import { getStorefrontCatalog } from '@/backend/features/catalog/catalog.service';
import { storefrontSortSchema } from '@/backend/features/catalog/catalog.validation';
import type { StorefrontCatalogFilters } from '@/backend/features/catalog/catalog.types';
import {
  STOREFRONT_PRICE_FILTER_MAX,
  STOREFRONT_PRICE_FILTER_MIN,
} from '@/common/storefront';

/**
 * Server-side helpers shared by the storefront listing pages. Not a route
 * (the `_` prefix excludes this file from the App Router).
 */

export type SearchParams = Record<string, string | string[] | undefined>;

function asString(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function asList(value: string | string[] | undefined): string[] {
  const single = asString(value);
  if (!single) return [];
  return single.split(',').map((part) => part.trim()).filter(Boolean);
}

function asPrice(value: string | string[] | undefined): number | undefined {
  const raw = asString(value);
  if (!raw) return undefined;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return undefined;
  return Math.min(
    STOREFRONT_PRICE_FILTER_MAX,
    Math.max(STOREFRONT_PRICE_FILTER_MIN, parsed),
  );
}

export function buildFilters(
  params: SearchParams,
  options: { categorySlug?: string; collectionSlug?: string } = {},
): StorefrontCatalogFilters {
  const parsedSort = storefrontSortSchema.safeParse(asString(params.sort));

  return {
    categorySlugs: options.categorySlug ? [options.categorySlug] : asList(params.category),
    collectionSlugs: options.collectionSlug ? [options.collectionSlug] : asList(params.collection),
    q: asString(params.q),
    minPrice: asPrice(params.minPrice),
    maxPrice: asPrice(params.maxPrice),
    sort: parsedSort.success ? parsedSort.data : undefined,
  };
}

export async function loadCatalog(
  params: SearchParams,
  options?: { categorySlug?: string; collectionSlug?: string },
) {
  const filters = buildFilters(params, options);
  const catalog = await getStorefrontCatalog(filters);
  return { catalog, filters };
}
