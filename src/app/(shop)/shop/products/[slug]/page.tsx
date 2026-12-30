import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TrackOnView from "@/components/analytics/TrackOnView";
import { ProductPage } from "@/components/storefront/ProductPage";
import { getProductPage, getSettings } from "@/lib/storefront/data";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProductPage(slug);
  if (!data) return {};
  const { product: p } = data;
  const title = [p.name, p.color?.name].filter(Boolean).join(", ");
  return {
    title: `${title} | SORvÈNE`,
    description: p.description || undefined,
    alternates: { canonical: `/shop/products/${p.slug}` },
    openGraph: { title, images: p.images.slice(0, 1) },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const [data, settings] = await Promise.all([getProductPage(slug), getSettings()]);
  if (!data) notFound();
  return (
    <>
      <TrackOnView
        event="view_item"
        payload={{
          item_id: data.product.slug,
          item_name: data.product.name,
          price: data.product.price,
          currency: "INR",
          category: data.product.categories?.[0]?.name,
          variant: data.product.color?.name,
        }}
      />
      <ProductPage key={data.product.id} {...data} settings={settings} />
    </>
  );
}
