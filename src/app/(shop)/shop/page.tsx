import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopPage } from "@/components/storefront/ShopPage";
import { getProducts, getSettings } from "@/lib/storefront/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { shop } = await getSettings();
  return { title: `${shop.title} | SORvÈNE`, alternates: { canonical: "/shop" } };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
  // Reading the address here means a filtered page arrives already filtered.
  const [products, settings] = await Promise.all([getProducts(), getSettings(), searchParams]);
  return (
    <Suspense>
      <ShopPage products={products} settings={settings} />
    </Suspense>
  );
}
