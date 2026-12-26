import { NextResponse } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/auth/requireAdmin', () => ({
  requireAdminApi: vi.fn(),
}));

vi.mock('@/backend/features/maintenance/maintenance.service', () => ({
  cleanupOrphanedImages: vi.fn(),
}));

import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { cleanupOrphanedImages } from '@/backend/features/maintenance/maintenance.service';
import { POST } from './route';

const requireAdminMock = vi.mocked(requireAdminApi);
const cleanupOrphanedImagesMock = vi.mocked(cleanupOrphanedImages);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  requireAdminMock.mockResolvedValue(null);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('POST /api/admin/maintenance/cleanup-images', () => {
  it('runs the cleanup and returns the counts', async () => {
    cleanupOrphanedImagesMock.mockResolvedValue({ scanned: 10, deleted: 3, failed: 0 });

    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ success: true, scanned: 10, deleted: 3, failed: 0 });
    expect(cleanupOrphanedImagesMock).toHaveBeenCalledTimes(1);
  });

  it('denies unauthenticated requests without running cleanup', async () => {
    requireAdminMock.mockResolvedValue(
      NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED' } }, { status: 401 }),
    );

    const response = await POST();

    expect(response.status).toBe(401);
    expect(cleanupOrphanedImagesMock).not.toHaveBeenCalled();
  });

  it('returns a non-leaking error when cleanup fails', async () => {
    cleanupOrphanedImagesMock.mockRejectedValue(new Error('R2 credentials missing'));

    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error.code).toBe('INTERNAL_ERROR');
    expect(body.error.message).not.toContain('R2 credentials');
  });
});
