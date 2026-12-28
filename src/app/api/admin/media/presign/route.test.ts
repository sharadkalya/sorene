import { NextRequest, NextResponse } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/auth/requireAdmin', () => ({
  requireAdminApi: vi.fn(),
}));

vi.mock('@/backend/features/media/media.service', () => ({
  presignImageUploads: vi.fn(),
}));

import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { presignImageUploads } from '@/backend/features/media/media.service';
import { AppError } from '@/backend/errors';
import { POST } from './route';

const requireAdminMock = vi.mocked(requireAdminApi);
const presignMock = vi.mocked(presignImageUploads);

function request(body: unknown) {
  return new NextRequest('http://localhost/api/admin/media/presign', {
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

describe('POST /api/admin/media/presign', () => {
  it('returns presigned uploads', async () => {
    presignMock.mockResolvedValue([
      { key: 'catalog/k.webp', url: 'https://cdn.example.com/catalog/k.webp', uploadUrl: 'https://r2/upload' },
    ]);

    const response = await POST(
      request({ files: [{ name: 'a.webp', type: 'image/webp', size: 1024 }] }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      success: true,
      files: [
        { key: 'catalog/k.webp', url: 'https://cdn.example.com/catalog/k.webp', uploadUrl: 'https://r2/upload' },
      ],
    });
    expect(presignMock).toHaveBeenCalledWith({
      files: [{ name: 'a.webp', type: 'image/webp', size: 1024 }],
    });
  });

  it('denies unauthenticated requests', async () => {
    requireAdminMock.mockResolvedValue(
      NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED' } }, { status: 401 }),
    );

    const response = await POST(request({ files: [] }));

    expect(response.status).toBe(401);
    expect(presignMock).not.toHaveBeenCalled();
  });

  it('maps validation errors and hides unexpected errors', async () => {
    presignMock.mockRejectedValueOnce(new AppError('VALIDATION_ERROR', 'Unsupported image type'));

    const invalid = await POST(request({ files: [] }));
    expect(invalid.status).toBe(400);

    presignMock.mockRejectedValueOnce(new Error('R2 credentials missing'));
    const failed = await POST(request({ files: [] }));
    const body = await failed.json();
    expect(failed.status).toBe(500);
    expect(body.error.code).toBe('INTERNAL_ERROR');
    expect(body.error.message).not.toContain('R2 credentials');
  });
});
