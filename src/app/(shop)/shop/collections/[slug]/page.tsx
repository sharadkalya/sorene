import { redirect } from 'next/navigation';

/** Storefront: collection pages now filter the shop listing by query. */
export default async function CollectionRedirectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  redirect(`/shop?collection=${encodeURIComponent(slug)}`);
}
