import { getR2PublicUrl } from '@/common/env';
import { deleteObjectKeys, listObjectKeys } from '@/backend/integrations/storage/r2-storage';
import { listFilePosts } from '../blog/file-posts';
import { listReferencedImageUrls } from './maintenance.repository';

export interface ImageCleanupResult {
  scanned: number;
  deleted: number;
  failed: number;
}

function toObjectKey(url: string, publicBaseUrl: string): string | null {
  const prefix = `${publicBaseUrl.replace(/\/+$/, '')}/`;
  if (!url.startsWith(prefix)) return null;
  const key = url.slice(prefix.length).replace(/[?#].*$/, '');
  return key || null;
}

/** Delete R2 objects that no stored record or file-based post references. */
export async function cleanupOrphanedImages(): Promise<ImageCleanupResult> {
  const [dbUrls, objectKeys] = await Promise.all([listReferencedImageUrls(), listObjectKeys()]);
  const publicBaseUrl = getR2PublicUrl();
  const referencedKeys = new Set<string>();

  const urls = [...dbUrls, ...listFilePosts().map((post) => post.coverImageUrl)];
  for (const url of urls) {
    const key = toObjectKey(url, publicBaseUrl);
    if (key) referencedKeys.add(key);
  }

  const orphans = objectKeys.filter((key) => !referencedKeys.has(key));
  const { deleted, failed } = await deleteObjectKeys(orphans);

  return { scanned: objectKeys.length, deleted, failed };
}
