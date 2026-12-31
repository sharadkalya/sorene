import { NextRequest, NextResponse } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

vi.mock('@/backend/auth/requireAdmin', () => ({
  requireAdminApi: vi.fn(),
}));

vi.mock('@/backend/features/storefront/storefront.service', () => ({
  updateStorefrontSettings: vi.fn(),
}));

vi.mock('@/backend/cache', () => ({
  revalidateSettingsCache: vi.fn(),
}));

import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { revalidateSettingsCache } from '@/backend/cache';
import { updateStorefrontSettings } from '@/backend/features/storefront/storefront.service';
import { AppError } from '@/backend/errors';
import { defaultSettings } from '@/lib/storefront/settings';
import { PUT } from './route';

const requireAdminMock = vi.mocked(requireAdminApi);
const updateMock = vi.mocked(updateStorefrontSettings);
const revalidateMock = vi.mocked(revalidatePath);
const revalidateSettingsCacheMock = vi.mocked(revalidateSettingsCache);

function request(body: unknown) {
  return new NextRequest('http://localhost/api/admin/storefront', {
    method: 'PUT',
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

describe('PUT /api/admin/storefront', () => {
  it('saves settings and revalidates storefront pages', async () => {
    updateMock.mockResolvedValue(defaultSettings);

    const response = await PUT(request(defaultSettings));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ success: true, settings: defaultSettings });
    expect(updateMock).toHaveBeenCalledWith(defaultSettings);
    expect(revalidateSettingsCacheMock).toHaveBeenCalled();
    expect(revalidateMock).toHaveBeenCalledWith('/', 'layout');
    expect(revalidateMock).toHaveBeenCalledWith('/shop/products/[slug]', 'page');
  });

  it('denies unauthenticated requests', async () => {
    requireAdminMock.mockResolvedValue(
      NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED' } }, { status: 401 }),
    );

    const response = await PUT(request(defaultSettings));

    expect(response.status).toBe(401);
    expect(updateMock).not.toHaveBeenCalled();
    expect(revalidateMock).not.toHaveBeenCalled();
  });

  it('maps validation errors and hides unexpected errors', async () => {
    updateMock.mockRejectedValueOnce(new AppError('VALIDATION_ERROR', 'Invalid settings'));
    const invalid = await PUT(request({}));
    expect(invalid.status).toBe(400);

    updateMock.mockRejectedValueOnce(new Error('database detail'));
    const failed = await PUT(request({}));
    const body = await failed.json();
    expect(failed.status).toBe(500);
    expect(body.error.code).toBe('INTERNAL_ERROR');
    expect(body.error.message).not.toContain('database detail');
  });
});
