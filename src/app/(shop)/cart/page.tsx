import type { Metadata } from "next";
import { connection } from "next/server";
import { CartPage } from "@/components/storefront/CartPage";
import { getProducts, getSettings } from "@/lib/storefront/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Your cart | SORvÈNE", robots: { index: false } };

export default async function Page() {
  // Read prices and status on every visit, never from the last build.
  await connection();
  const [products, settings] = await Promise.all([getProducts(), getSettings()]);
  return <CartPage products={products} settings={settings} />;
}
