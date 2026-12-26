import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./maintenance.repository', () => ({
  listReferencedImageUrls: vi.fn(),
}));

vi.mock('@/backend/integrations/storage/r2-storage', () => ({
  listObjectKeys: vi.fn(),
  deleteObjectKeys: vi.fn(),
}));

vi.mock('../blog/file-posts', () => ({
  listFilePosts: vi.fn(),
}));

import { deleteObjectKeys, listObjectKeys } from '@/backend/integrations/storage/r2-storage';
import { listFilePosts } from '../blog/file-posts';
import { listReferencedImageUrls } from './maintenance.repository';
import { cleanupOrphanedImages } from './maintenance.service';

const listReferencedImageUrlsMock = vi.mocked(listReferencedImageUrls);
const listObjectKeysMock = vi.mocked(listObjectKeys);
const deleteObjectKeysMock = vi.mocked(deleteObjectKeys);
const listFilePostsMock = vi.mocked(listFilePosts);

beforeEach(() => {
  vi.clearAllMocks();
  process.env.R2_PUBLIC_URL = 'https://cdn.example.com/';
  listReferencedImageUrlsMock.mockResolvedValue([]);
  listFilePostsMock.mockReturnValue([]);
  listObjectKeysMock.mockResolvedValue([]);
  deleteObjectKeysMock.mockResolvedValue({ deleted: 0, failed: 0 });
});

describe('cleanupOrphanedImages', () => {
  it('deletes bucket objects that no record references', async () => {
    listReferencedImageUrlsMock.mockResolvedValue([
      'https://cdn.example.com/catalog/keep.jpg',
      'https://cdn.example.com/catalog/keep.jpg?version=2',
      'https://other-cdn.example.com/catalog/keep.jpg',
    ]);
    listFilePostsMock.mockReturnValue([
      {
        coverImageUrl: 'https://cdn.example.com/blog/cover.jpg',
        content: '',
      } as never,
    ]);
    listObjectKeysMock.mockResolvedValue([
      'catalog/keep.jpg',
      'blog/cover.jpg',
      'catalog/orphan.jpg',
      'avatars/orphan.png',
    ]);
    deleteObjectKeysMock.mockResolvedValue({ deleted: 2, failed: 0 });

    const result = await cleanupOrphanedImages();

    expect(deleteObjectKeysMock).toHaveBeenCalledWith(['catalog/orphan.jpg', 'avatars/orphan.png']);
    expect(result).toEqual({ scanned: 4, deleted: 2, failed: 0 });
  });

  it('reports partial deletion failures', async () => {
    listObjectKeysMock.mockResolvedValue(['catalog/a.jpg', 'catalog/b.jpg']);
    deleteObjectKeysMock.mockResolvedValue({ deleted: 1, failed: 1 });

    await expect(cleanupOrphanedImages()).resolves.toEqual({ scanned: 2, deleted: 1, failed: 1 });
  });
});
