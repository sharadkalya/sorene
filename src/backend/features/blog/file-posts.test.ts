import { describe, expect, it } from 'vitest';
import { getFilePostBySlug, listFilePosts } from './file-posts';

describe('blog file posts', () => {
  it('loads every Markdown article in content/blog', () => {
    const posts = listFilePosts();
    expect(posts.length).toBeGreaterThanOrEqual(15);
    expect(posts.every((post) => post.status === 'published')).toBe(true);
    expect(new Set(posts.map((post) => post.slug)).size).toBe(posts.length);
  });

  it('sorts posts newest first by publishedAt', () => {
    const posts = listFilePosts();
    const dates = posts.map((post) => post.publishedAt ?? '');
    const sorted = [...dates].sort((a, b) => b.localeCompare(a));
    expect(dates).toEqual(sorted);
  });

  it('reads SEO metadata for a known article', () => {
    const post = getFilePostBySlug('how-to-organise-everyday-handbag');
    expect(post).not.toBeNull();
    expect(post?.title).toBe("Your Bag Isn't Too Small. It Might Just Be Poorly Organised.");
    expect(post?.seoTitle).toBe('How to Organise Your Everyday Handbag Without Carrying Less');
    expect(post?.content).toContain('## 1. Stop Treating Your Bag Like One Big Compartment');
  });

  it('returns null for an unknown slug', () => {
    expect(getFilePostBySlug('not-a-real-post')).toBeNull();
  });

  it('derives the slug from the file name', () => {
    const post = getFilePostBySlug('questions-before-buying-handbag');
    expect(post?.slug).toBe('questions-before-buying-handbag');
  });
});
