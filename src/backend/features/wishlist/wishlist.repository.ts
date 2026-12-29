import { getMongoConnection } from '@/backend/integrations/database/connection';
import CustomerModel from '@/backend/integrations/database/models/Customer';
import ProductModel, { type IProduct } from '@/backend/integrations/database/models/Product';
import { listMediaAssetsByUrls } from '@/backend/features/media/media.repository';
import {
  LEGACY_PRODUCT_STATUSES,
  VISIBLE_PRODUCT_STATUSES,
} from '@/common/product-status';
import type { WishlistProduct } from './wishlist.types';

const VISIBLE_STATUS_VALUES = [...VISIBLE_PRODUCT_STATUSES, ...LEGACY_PRODUCT_STATUSES];

/**
 * Persistence for wishlists.
 *
 * Wishlist storage lives on the Customer document (a plain array of product
 * slugs), so this repository owns the Customer model for that array - just
 * like the catalog repository owns Product. It also reads Product (read-only)
 * to hydrate slugs into displayable summaries; that cross-feature read is the
 * reason both models are imported here rather than re-implementing product
 * hydration in the wishlist feature.
 */

type ProductDoc = IProduct & { _id: { toString(): string } };

function toWishlistProduct(doc: ProductDoc): WishlistProduct {
  return {
    slug: doc.slug,
    name: doc.name,
    price: doc.price,
    compareAtPrice: doc.compareAtPrice ?? null,
    image: doc.images?.[0] ?? '',
    status: doc.status,
  };
}

/** Raw slug list for a customer, or null when the customer is missing. */
export async function getCustomerWishlist(customerId: string): Promise<string[] | null> {
  await getMongoConnection();
  const doc = await CustomerModel.findById(customerId).select({ wishlist: 1 }).exec();
  if (!doc) return null;
  return (doc.wishlist ?? []).slice();
}

/** Idempotently add a slug and return the updated slug list. */
export async function addWishlistSlug(customerId: string, slug: string): Promise<string[] | null> {
  await getMongoConnection();
  const doc = await CustomerModel.findByIdAndUpdate(
    customerId,
    { $addToSet: { wishlist: slug } },
    { new: true, runValidators: true },
  );
  if (!doc) return null;
  return (doc.wishlist ?? []).slice();
}

/** Remove a slug (no-op if absent) and return the updated slug list. */
export async function removeWishlistSlug(customerId: string, slug: string): Promise<string[] | null> {
  await getMongoConnection();
  const doc = await CustomerModel.findByIdAndUpdate(
    customerId,
    { $pull: { wishlist: slug } },
    { new: true, runValidators: true },
  );
  if (!doc) return null;
  return (doc.wishlist ?? []).slice();
}

/** True when `slug` resolves to a storefront-visible product. */
export async function findActiveProductBySlug(slug: string): Promise<boolean> {
  await getMongoConnection();
  const count = await ProductModel.countDocuments({
    slug,
    status: { $in: VISIBLE_STATUS_VALUES },
  }).exec();
  return count > 0;
}

/** Hydrate wishlist slugs into visible product summaries, preserving order. */
export async function hydrateWishlistProducts(slugs: string[]): Promise<WishlistProduct[]> {
  if (slugs.length === 0) return [];

  await getMongoConnection();
  const docs = await ProductModel.find({
    slug: { $in: slugs },
    status: { $in: VISIBLE_STATUS_VALUES },
  }).exec();

  const bySlug = new Map<string, WishlistProduct>();
  for (const doc of docs) {
    const product = toWishlistProduct(doc as ProductDoc);
    bySlug.set(product.slug, product);
  }

  const ordered = slugs
    .map((slug) => bySlug.get(slug))
    .filter((product): product is WishlistProduct => product !== undefined);

  const urls = [...new Set(ordered.map((product) => product.image).filter(Boolean))];
  if (urls.length === 0) return ordered;
  const assets = await listMediaAssetsByUrls(urls);
  const byUrl = new Map(assets.map((asset) => [asset.originalUrl, asset]));
  return ordered.map((product) => ({
    ...product,
    imageAsset: byUrl.get(product.image) ?? null,
  }));
}
