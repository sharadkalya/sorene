/** Product lifecycle/availability statuses shared by server and browser. */

export const PRODUCT_STATUSES = [
  'draft',
  'published',
  'out_of_stock',
  'coming_soon',
  'archived',
] as const;

export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

/** Legacy stored status value; normalized to `published` on read. */
export const LEGACY_PRODUCT_STATUSES = ['active'] as const;

/** Statuses hidden from shoppers. Every other status is visible. */
export const HIDDEN_PRODUCT_STATUSES: readonly ProductStatus[] = ['draft', 'archived'];

export const VISIBLE_PRODUCT_STATUSES: readonly ProductStatus[] = PRODUCT_STATUSES.filter(
  (status) => !HIDDEN_PRODUCT_STATUSES.includes(status),
);

/** Statuses that can be added to the cart and ordered. */
export const PURCHASABLE_PRODUCT_STATUSES: readonly ProductStatus[] = ['published'];

export function isProductVisible(status: ProductStatus): boolean {
  return !HIDDEN_PRODUCT_STATUSES.includes(status);
}

export function isProductPurchasable(status: ProductStatus): boolean {
  return PURCHASABLE_PRODUCT_STATUSES.includes(status);
}
