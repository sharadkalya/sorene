import ProductNotFound from '@/frontend/features/storefront/ProductNotFound';

export const metadata = {
  title: 'Product not found',
};

/** Storefront: 404 for unknown or hidden products. */
export default function ProductNotFoundPage() {
  return <ProductNotFound />;
}
