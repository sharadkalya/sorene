import { NextRequest, NextResponse } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/auth/requireAdmin', () => ({
  requireAdminApi: vi.fn(),
}));

vi.mock('@/backend/features/media/media.service', () => ({
  confirmImageUploads: vi.fn(),
}));

import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { confirmImageUploads } from '@/backend/features/media/media.service';
import { AppError } from '@/backend/errors';
import { POST } from './route';

const requireAdminMock = vi.mocked(requireAdminApi);
const confirmMock = vi.mocked(confirmImageUploads);

function request(body: unknown) {
  return new NextRequest('http://localhost/api/admin/media/confirm', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  requireAdminMock.mockResolvedValue(null);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('POST /api/admin/media/confirm', () => {
  it('returns confirmed public urls', async () => {
    confirmMock.mockResolvedValue([
      { key: 'catalog/k.webp', url: 'https://cdn.example.com/catalog/k.webp', size: 1024 },
    ]);

    const response = await POST(request({ keys: ['catalog/k.webp'] }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      success: true,
      files: [{ key: 'catalog/k.webp', url: 'https://cdn.example.com/catalog/k.webp', size: 1024 }],
    });
    expect(confirmMock).toHaveBeenCalledWith({ keys: ['catalog/k.webp'] });
  });

  it('denies unauthenticated requests', async () => {
    requireAdminMock.mockResolvedValue(
      NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED' } }, { status: 401 }),
    );

    const response = await POST(request({ keys: [] }));

    expect(response.status).toBe(401);
    expect(confirmMock).not.toHaveBeenCalled();
  });

  it('maps validation errors and hides unexpected errors', async () => {
    confirmMock.mockRejectedValueOnce(new AppError('VALIDATION_ERROR', 'Invalid image key.'));

    const invalid = await POST(request({ keys: ['bad'] }));
    expect(invalid.status).toBe(400);

    confirmMock.mockRejectedValueOnce(new Error('Access denied for bucket'));
    const failed = await POST(request({ keys: ['bad'] }));
    const body = await failed.json();
    expect(failed.status).toBe(500);
    expect(body.error.code).toBe('INTERNAL_ERROR');
    expect(body.error.message).not.toContain('Access denied');
  });
});
