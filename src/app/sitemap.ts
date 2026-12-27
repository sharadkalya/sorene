import type { MetadataRoute } from 'next';
import { listStorefrontPosts } from '@/backend/features/blog/storefront';
import { getSiteUrl } from '@/common/env';

export const dynamic = 'force-dynamic';

/** Sitemap: static storefront routes plus every published blog post. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();

  const staticRoutes = ['', '/shop', '/blog'];
  const contentRoutes = [
    '/about',
    '/contact',
    '/faq',
    '/shipping',
    '/returns',
    '/cancellation',
    '/payment-information',
    '/terms',
    '/privacy',
  ];
  const entries: MetadataRoute.Sitemap = [
    ...staticRoutes.map((path) => ({
      url: `${siteUrl}${path}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 1,
    })),
    ...contentRoutes.map((path) => ({
      url: `${siteUrl}${path}`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
  ];

  try {
    const posts = await listStorefrontPosts();
    for (const post of posts) {
      entries.push({
        url: `${siteUrl}/blog/${post.slug}`,
        lastModified: post.updatedAt ? new Date(post.updatedAt) : new Date(),
        changeFrequency: 'weekly',
        priority: 0.7,
      });
    }
  } catch {
    // A missing/unreachable database shouldn't take down the sitemap - serve
    // the static routes only until the connection recovers.
  }

  return entries;
}
