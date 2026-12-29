import { NextResponse } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/auth/requireAdmin', () => ({
  requireAdminApi: vi.fn(),
}));

vi.mock('@/backend/features/media/media.service', () => ({
  getMediaImageAssetById: vi.fn(),
}));

import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { getMediaImageAssetById } from '@/backend/features/media/media.service';
import { AppError } from '@/backend/errors';
import { GET } from './route';

const requireAdminMock = vi.mocked(requireAdminApi);
const getByIdMock = vi.mocked(getMediaImageAssetById);

const image = {
  id: 'img1',
  originalKey: 'catalog/k.jpg',
  originalUrl: 'https://cdn.example.com/catalog/k.jpg',
  originalWidth: 1200,
  originalHeight: 800,
  originalFormat: 'jpeg',
  originalSize: 2048,
  originalContentType: 'image/jpeg',
  variants: [],
  status: 'processing' as const,
  error: null,
  attempts: 1,
  processingStartedAt: '2026-01-01T00:00:00.000Z',
  processedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  requireAdminMock.mockResolvedValue(null);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GET /api/admin/media/[id]', () => {
  it('returns the image asset', async () => {
    getByIdMock.mockResolvedValue(image);

    const response = await GET(new Request('http://localhost/api/admin/media/img1'), {
      params: Promise.resolve({ id: 'img1' }),
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ success: true, image });
    expect(getByIdMock).toHaveBeenCalledWith('img1');
  });

  it('denies unauthenticated requests', async () => {
    requireAdminMock.mockResolvedValue(
      NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED' } }, { status: 401 }),
    );

    const response = await GET(new Request('http://localhost/api/admin/media/img1'), {
      params: Promise.resolve({ id: 'img1' }),
    });

    expect(response.status).toBe(401);
    expect(getByIdMock).not.toHaveBeenCalled();
  });

  it('maps not found errors safely', async () => {
    getByIdMock.mockRejectedValue(new AppError('NOT_FOUND', 'Image not found.'));

    const response = await GET(new Request('http://localhost/api/admin/media/missing'), {
      params: Promise.resolve({ id: 'missing' }),
    });
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error.code).toBe('NOT_FOUND');
  });
});
