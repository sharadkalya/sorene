import '@/components/storefront/storefront.css';
import { SiteFooter } from '@/components/storefront/SiteFooter';
import { SiteHeader } from '@/components/storefront/SiteHeader';
import { getCurrentCustomer } from '@/backend/auth/customer-session';
import { getWishlist } from '@/backend/features/wishlist/wishlist.service';
import CatalogSearch from '@/frontend/features/storefront/CatalogSearch';
import {
  StorefrontAuthProvider,
} from '@/frontend/features/wishlist/StorefrontAuthContext';
import WishlistPersistence from '@/frontend/features/wishlist/WishlistPersistence';
import { getCategories, getCollections, getSettings } from '@/lib/storefront/data';

/** Storefront chrome for the shop, product, wishlist, cart and hint pages. */
export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const session = await getCurrentCustomer();
  const isAuthenticated = Boolean(session);

  let wishlistSlugs: string[] = [];
  if (session) {
    try {
      wishlistSlugs = (await getWishlist(session.customerId)).map((product) => product.slug);
    } catch {
      // A stale session pointing at a deleted customer shouldn't take down
      // the storefront chrome - fall back to an empty wishlist.
      wishlistSlugs = [];
    }
  }

  const [settings, collections, categories] = await Promise.all([
    getSettings(),
    getCollections(),
    getCategories(),
  ]);

  return (
    <div className="min-h-screen bg-base-100 flex flex-col">
      <StorefrontAuthProvider
        value={{
          isAuthenticated,
          wishlistCount: wishlistSlugs.length,
          wishlistSlugs,
        }}
      >
        <SiteHeader
          settings={settings}
          collections={collections}
          categories={categories}
          search={<CatalogSearch basePath="/shop" preserveParams={false} size="sm" />}
        />
        <WishlistPersistence />
        <div className="flex-1">{children}</div>
        <SiteFooter settings={settings} />
      </StorefrontAuthProvider>
    </div>
  );
}
