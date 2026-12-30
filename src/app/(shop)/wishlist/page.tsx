import type { Metadata } from "next";
import { connection } from "next/server";
import { WishlistPage } from "@/components/storefront/WishlistPage";
import { getProducts, getSettings } from "@/lib/storefront/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Your wishlist | SORvÈNE", robots: { index: false } };

export default async function Page() {
  // Read prices and status on every visit, never from the last build.
  await connection();
  const [products, settings] = await Promise.all([getProducts(), getSettings()]);
  return <WishlistPage products={products} settings={settings} />;
}
