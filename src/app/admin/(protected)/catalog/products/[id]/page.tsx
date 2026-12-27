import { notFound } from 'next/navigation';
import { AppError } from '@/backend/errors';
import {
  getAdminCategories,
  getAdminCollections,
  getAdminProduct,
  getAdminProducts,
} from '@/backend/features/catalog/catalog.service';
import ProductEditor from '@/frontend/features/admin/catalog/ProductEditor';

export const dynamic = 'force-dynamic';

async function loadProductEditorData(id: string) {
  try {
    const [product, categories, collections, products] = await Promise.all([
      getAdminProduct(id),
      getAdminCategories(),
      getAdminCollections(),
      getAdminProducts(),
    ]);
    return { product, categories, collections, products };
  } catch (error) {
    if (error instanceof AppError && error.code === 'NOT_FOUND') {
      notFound();
    }
    throw error;
  }
}

/** Admin: edit one product with the full catalog detail form. */
export default async function AdminProductEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { product, categories, collections, products } = await loadProductEditorData(id);

  return (
    <ProductEditor
      key={product.id}
      product={product}
      categories={categories}
      collections={collections}
      products={products}
    />
  );
}
