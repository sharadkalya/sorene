import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./r2-client', () => ({
  getR2Client: vi.fn(),
}));

import { getR2Client } from './r2-client';
import { checkStorageHealth, deleteObjectKeys, listObjectKeys } from './r2-storage';

const getR2ClientMock = vi.mocked(getR2Client);

function fakeClient() {
  return { send: vi.fn() };
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.R2_BUCKET_NAME = 'test-bucket';
});

describe('checkStorageHealth', () => {
  it('reports ok after a successful upload and delete', async () => {
    const client = fakeClient();
    client.send.mockResolvedValue({});
    getR2ClientMock.mockReturnValue(client as never);

    const result = await checkStorageHealth();

    expect(result.ok).toBe(true);
    expect(result.deleted).toBe(true);
    expect(result.bucket).toBe('test-bucket');
    expect(result.key).toMatch(/^status-checks\/.+\.png$/);
    expect(client.send).toHaveBeenCalledTimes(2);
  });

  it('reports a failure when the upload fails', async () => {
    const client = fakeClient();
    client.send.mockRejectedValueOnce(new Error('403 Forbidden'));
    getR2ClientMock.mockReturnValue(client as never);

    const result = await checkStorageHealth();

    expect(result.ok).toBe(false);
    expect(result.deleted).toBe(false);
    expect(result.error).toContain('403 Forbidden');
  });

  it('reports a failure when the delete fails', async () => {
    const client = fakeClient();
    client.send.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('delete failed'));
    getR2ClientMock.mockReturnValue(client as never);

    const result = await checkStorageHealth();

    expect(result.ok).toBe(false);
    expect(result.deleted).toBe(false);
    expect(result.error).toContain('delete failed');
  });

  it('reports missing configuration without throwing', async () => {
    delete process.env.R2_BUCKET_NAME;

    const result = await checkStorageHealth();

    expect(result.ok).toBe(false);
    expect(result.error).toContain('R2_BUCKET_NAME');
  });
});

describe('listObjectKeys', () => {
  it('follows pagination and returns every key', async () => {
    const client = fakeClient();
    client.send
      .mockResolvedValueOnce({
        Contents: [{ Key: 'catalog/a.jpg' }, { Key: 'catalog/b.jpg' }],
        IsTruncated: true,
        NextContinuationToken: 'page-2',
      })
      .mockResolvedValueOnce({
        Contents: [{ Key: 'avatars/c.png' }],
        IsTruncated: false,
      });
    getR2ClientMock.mockReturnValue(client as never);

    const keys = await listObjectKeys();

    expect(keys).toEqual(['catalog/a.jpg', 'catalog/b.jpg', 'avatars/c.png']);
    expect(client.send).toHaveBeenCalledTimes(2);
  });

  it('returns an empty list when the bucket has no objects', async () => {
    const client = fakeClient();
    client.send.mockResolvedValueOnce({ Contents: [], IsTruncated: false });
    getR2ClientMock.mockReturnValue(client as never);

    await expect(listObjectKeys()).resolves.toEqual([]);
  });
});

describe('deleteObjectKeys', () => {
  it('does nothing for an empty key list', async () => {
    const client = fakeClient();
    getR2ClientMock.mockReturnValue(client as never);

    await expect(deleteObjectKeys([])).resolves.toEqual({ deleted: 0, failed: 0 });
    expect(client.send).not.toHaveBeenCalled();
  });

  it('deletes keys and counts per-object errors', async () => {
    const client = fakeClient();
    client.send.mockResolvedValueOnce({ Errors: [{ Key: 'catalog/b.jpg' }] });
    getR2ClientMock.mockReturnValue(client as never);

    const result = await deleteObjectKeys(['catalog/a.jpg', 'catalog/b.jpg']);

    expect(result).toEqual({ deleted: 1, failed: 1 });
  });

  it('counts a failed batch without throwing', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const client = fakeClient();
    client.send.mockRejectedValueOnce(new Error('request failed'));
    getR2ClientMock.mockReturnValue(client as never);

    const result = await deleteObjectKeys(['catalog/a.jpg', 'catalog/b.jpg']);

    expect(result).toEqual({ deleted: 0, failed: 2 });
    vi.restoreAllMocks();
  });
});
