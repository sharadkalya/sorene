import type { BlogPostRecord } from './blog.types';
import {
  getStorefrontPostBySlug as getDbPostBySlug,
  getStorefrontPosts as getDbPosts,
} from './blog.service';
import { getFilePostBySlug, listFilePosts } from './file-posts';

/**
 * Storefront blog reads: file-based articles (versioned in the repo) plus
 * admin-authored posts (MongoDB). File posts win on a slug conflict so a
 * migrated article has exactly one source of truth.
 */

function sortNewestFirst(posts: BlogPostRecord[]): BlogPostRecord[] {
  return posts.sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
}

export async function listStorefrontPosts(): Promise<BlogPostRecord[]> {
  let dbPosts: BlogPostRecord[] = [];
  try {
    dbPosts = await getDbPosts();
  } catch {
    // A missing/unreachable database should not hide file-based articles.
    dbPosts = [];
  }

  const bySlug = new Map<string, BlogPostRecord>();
  for (const post of dbPosts) bySlug.set(post.slug, post);
  for (const post of listFilePosts()) bySlug.set(post.slug, post);

  return sortNewestFirst([...bySlug.values()]);
}

export async function findStorefrontPostBySlug(slug: string): Promise<BlogPostRecord> {
  const filePost = getFilePostBySlug(slug);
  if (filePost) return filePost;
  return getDbPostBySlug(slug);
}
