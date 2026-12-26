import { PRODUCT_STATUSES, type ProductStatus } from '@/common/product-status';

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  draft: 'Draft',
  published: 'Published',
  out_of_stock: 'Out of stock',
  coming_soon: 'Coming soon',
  archived: 'Archived',
};

export type ProductStatusBadgeVariant = 'neutral' | 'info' | 'success' | 'warning' | 'error' | 'ghost';

export const PRODUCT_STATUS_BADGE: Record<ProductStatus, ProductStatusBadgeVariant> = {
  draft: 'ghost',
  published: 'success',
  out_of_stock: 'warning',
  coming_soon: 'info',
  archived: 'neutral',
};

export interface ProductStatusOption {
  value: ProductStatus;
  label: string;
}

export const PRODUCT_STATUS_OPTIONS: readonly ProductStatusOption[] = PRODUCT_STATUSES.map(
  (value) => ({ value, label: PRODUCT_STATUS_LABELS[value] }),
);
