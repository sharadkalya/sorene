import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import type { BlogPostRecord } from './blog.types';

/**
 * File-based blog content. Articles live as one Markdown file per post in
 * `content/blog/`, with YAML frontmatter for SEO metadata and the article
 * body below it. The file name (without `.md`) is the URL slug.
 *
 * This module is server-only and has no database dependency, so file posts
 * are available in every environment and can be statically generated.
 */

const CONTENT_DIR = path.join(process.cwd(), 'content', 'blog');

interface BlogPostFrontmatter {
  title?: unknown;
  seoTitle?: unknown;
  metaDescription?: unknown;
  excerpt?: unknown;
  tags?: unknown;
  authorName?: unknown;
  publishedAt?: unknown;
  coverImageUrl?: unknown;
  canonicalUrl?: unknown;
}

function readString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function readTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((tag): tag is string => typeof tag === 'string' && tag.trim() !== '');
}

function parseFile(filePath: string): BlogPostRecord {
  const slug = path.basename(filePath, '.md');
  const raw = fs.readFileSync(filePath, 'utf8');
  const { data, content } = matter(raw) as { data: BlogPostFrontmatter; content: string };

  const title = readString(data.title).trim();
  const publishedAt = readString(data.publishedAt).trim();

  if (!title) throw new Error(`Blog post is missing a title: ${filePath}`);
  if (!publishedAt || Number.isNaN(Date.parse(publishedAt))) {
    throw new Error(`Blog post is missing a valid publishedAt: ${filePath}`);
  }
  if (!content.trim()) throw new Error(`Blog post has no content: ${filePath}`);

  return {
    id: slug,
    title,
    seoTitle: readString(data.seoTitle).trim(),
    slug,
    metaDescription: readString(data.metaDescription).trim(),
    excerpt: readString(data.excerpt).trim(),
    content,
    coverImageUrl: readString(data.coverImageUrl).trim(),
    tags: readTags(data.tags),
    status: 'published',
    publishedAt,
    authorName: readString(data.authorName).trim(),
    canonicalUrl: readString(data.canonicalUrl).trim(),
    createdAt: publishedAt,
    updatedAt: publishedAt,
  };
}

function isArticleFile(name: string): boolean {
  return name.endsWith('.md') && name !== 'README.md';
}

export function listFilePosts(): BlogPostRecord[] {
  if (!fs.existsSync(CONTENT_DIR)) return [];
  const posts = fs
    .readdirSync(CONTENT_DIR)
    .filter(isArticleFile)
    .map((name) => parseFile(path.join(CONTENT_DIR, name)));

  return posts.sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
}

export function getFilePostBySlug(slug: string): BlogPostRecord | null {
  const filePath = path.join(CONTENT_DIR, `${slug}.md`);
  if (!fs.existsSync(filePath)) return null;
  return parseFile(filePath);
}
