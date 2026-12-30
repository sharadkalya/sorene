import { StorefrontSettingsForm } from '@/components/admin/StorefrontSettingsForm';
import { getAdminProducts } from '@/backend/features/catalog/catalog.service';
import { getSettings } from '@/lib/storefront/data';

export const dynamic = 'force-dynamic';

/** Admin: edit storefront copy, images, labels and links. */
export default async function AdminStorefrontSettingsPage() {
  const [initial, products] = await Promise.all([getSettings(), getAdminProducts()]);
  const options = products.map((product) => ({ name: product.name, slug: product.slug }));

  return <StorefrontSettingsForm initial={initial} products={options} />;
}
