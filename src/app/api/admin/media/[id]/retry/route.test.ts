import { NextResponse } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/auth/requireAdmin', () => ({
  requireAdminApi: vi.fn(),
}));

vi.mock('@/backend/features/media/media.service', () => ({
  retryMediaImageProcessing: vi.fn(),
}));

vi.mock('@/backend/features/media/media.processing', () => ({
  scheduleMediaImageProcessing: vi.fn(),
}));

import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { retryMediaImageProcessing } from '@/backend/features/media/media.service';
import { scheduleMediaImageProcessing } from '@/backend/features/media/media.processing';
import { AppError } from '@/backend/errors';
import { POST } from './route';

const requireAdminMock = vi.mocked(requireAdminApi);
const retryMock = vi.mocked(retryMediaImageProcessing);
const scheduleMock = vi.mocked(scheduleMediaImageProcessing);

const image = {
  id: 'img1',
  originalKey: 'catalog/k.jpg',
  originalUrl: 'https://cdn.example.com/catalog/k.jpg',
  originalWidth: null,
  originalHeight: null,
  originalFormat: null,
  originalSize: 2048,
  originalContentType: 'image/jpeg',
  variants: [],
  status: 'uploaded' as const,
  error: null,
  attempts: 1,
  processingStartedAt: null,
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

describe('POST /api/admin/media/[id]/retry', () => {
  it('resets the image and schedules processing again', async () => {
    retryMock.mockResolvedValue(image);

    const response = await POST(new Request('http://localhost/api/admin/media/img1/retry', { method: 'POST' }), {
      params: Promise.resolve({ id: 'img1' }),
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ success: true, image });
    expect(retryMock).toHaveBeenCalledWith('img1');
    expect(scheduleMock).toHaveBeenCalledWith(['catalog/k.jpg']);
  });

  it('denies unauthenticated requests', async () => {
    requireAdminMock.mockResolvedValue(
      NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED' } }, { status: 401 }),
    );

    const response = await POST(new Request('http://localhost/api/admin/media/img1/retry', { method: 'POST' }), {
      params: Promise.resolve({ id: 'img1' }),
    });

    expect(response.status).toBe(401);
    expect(retryMock).not.toHaveBeenCalled();
    expect(scheduleMock).not.toHaveBeenCalled();
  });

  it('maps conflict errors without scheduling', async () => {
    retryMock.mockRejectedValue(new AppError('CONFLICT', 'Image is already processing.'));

    const response = await POST(new Request('http://localhost/api/admin/media/img1/retry', { method: 'POST' }), {
      params: Promise.resolve({ id: 'img1' }),
    });
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.error.code).toBe('CONFLICT');
    expect(scheduleMock).not.toHaveBeenCalled();
  });
});
