import { notFound } from 'next/navigation';
import { AppError } from '@/backend/errors';
import { getRelatedProducts, getStorefrontProductBySlug } from '@/backend/features/catalog/catalog.service';
import ProductDetail from '@/frontend/features/storefront/ProductDetail';
import TrackOnView from '@/components/analytics/TrackOnView';

export const dynamic = 'force-dynamic';

async function loadProductPage(slug: string) {
  try {
    const product = await getStorefrontProductBySlug(slug);
    const related = await getRelatedProducts(product);
    return { product, related };
  } catch (error) {
    if (error instanceof AppError && error.code === 'NOT_FOUND') {
      notFound();
    }
    throw error;
  }
}

/** Storefront: single product detail page. */
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { product, related } = await loadProductPage(slug);

  return (
    <>
      <TrackOnView
        event="view_item"
        payload={{
          item_id: product.slug,
          item_name: product.name,
          price: product.price,
          currency: 'INR',
          category: product.categories[0]?.name,
          variant: product.color?.name,
        }}
      />
      <ProductDetail product={product} related={related} />
    </>
  );
}
