import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanupImages } from './api';

function mockResponse(
  body: unknown,
  options: { ok?: boolean; status?: number; jsonRejects?: boolean } = {},
): Response {
  return {
    ok: options.ok ?? true,
    status: options.status ?? 200,
    json: options.jsonRejects
      ? vi.fn().mockRejectedValue(new Error('Invalid JSON'))
      : vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('admin maintenance api', () => {
  it('posts to the cleanup endpoint and returns the counts', async () => {
    vi.mocked(fetch).mockResolvedValue(
      mockResponse({ success: true, scanned: 12, deleted: 3, failed: 0 }),
    );

    const result = await cleanupImages();

    expect(fetch).toHaveBeenCalledWith(
      '/api/admin/maintenance/cleanup-images',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(result).toEqual({ scanned: 12, deleted: 3, failed: 0 });
  });

  it('throws the server message when success is false', async () => {
    vi.mocked(fetch).mockResolvedValue(
      mockResponse(
        { success: false, error: { message: 'Authentication required.' } },
        { ok: false, status: 401 },
      ),
    );

    await expect(cleanupImages()).rejects.toThrow('Authentication required.');
  });

  it('throws the fallback when the response is not JSON', async () => {
    vi.mocked(fetch).mockResolvedValue(mockResponse(null, { jsonRejects: true }));

    await expect(cleanupImages()).rejects.toThrow('Could not clean up images. Please try again.');
  });

  it('throws the fallback when the payload is missing counts', async () => {
    vi.mocked(fetch).mockResolvedValue(mockResponse({ success: true }));

    await expect(cleanupImages()).rejects.toThrow('Could not clean up images. Please try again.');
  });
});
