import { redirect } from 'next/navigation';

/** Storefront: category pages now filter the shop listing by query. */
export default async function CategoryRedirectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  redirect(`/shop?type=${encodeURIComponent(slug)}`);
}
