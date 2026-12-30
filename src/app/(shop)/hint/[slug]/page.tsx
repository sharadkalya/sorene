import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HintPage } from "@/components/storefront/HintPage";
import { getProductPage, getSettings } from "@/lib/storefront/data";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ from?: string | string[] }> };

export const metadata: Metadata = { title: "A hint for you | SORvÈNE", robots: { index: false } };

export default async function Page({ params, searchParams }: Props) {
  const [{ slug }, { from }] = await Promise.all([params, searchParams]);
  const [data, settings] = await Promise.all([getProductPage(slug), getSettings()]);
  if (!data) notFound();
  return <HintPage product={data.product} from={(typeof from === "string" ? from : "").trim().slice(0, 24)} settings={settings} />;
}
