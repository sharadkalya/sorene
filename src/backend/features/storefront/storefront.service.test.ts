import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./storefront.repository', () => ({
  getSavedStorefrontSettings: vi.fn(),
  saveStorefrontSettings: vi.fn(),
}));

import * as repo from './storefront.repository';
import {
  getSavedStorefrontSettings,
  getStorefrontSettings,
  updateStorefrontSettings,
} from './storefront.service';

const getSavedMock = vi.mocked(repo.getSavedStorefrontSettings);
const saveMock = vi.mocked(repo.saveStorefrontSettings);

beforeEach(() => {
  vi.clearAllMocks();
});

describe('getStorefrontSettings', () => {
  it('returns defaults when nothing has been saved', async () => {
    getSavedMock.mockResolvedValue(null);

    const settings = await getStorefrontSettings();

    expect(settings.shop.title).toBe('All bags');
    expect(settings.pouches.length).toBeGreaterThan(0);
  });

  it('merges saved values over defaults', async () => {
    getSavedMock.mockResolvedValue({ shop: { title: 'Every bag' }, heartColor: '#123456' });

    const settings = await getStorefrontSettings();

    expect(settings.shop.title).toBe('Every bag');
    expect(settings.shop.note).toBe('Pull a cord to see one colour.');
    expect(settings.heartColor).toBe('#123456');
  });
});

describe('getSavedStorefrontSettings', () => {
  it('passes through the repository result', async () => {
    getSavedMock.mockResolvedValue(null);
    await expect(getSavedStorefrontSettings()).resolves.toBeNull();
  });
});

describe('updateStorefrontSettings', () => {
  it('validates, applies defaults, drops unknown keys and saves', async () => {
    saveMock.mockResolvedValue(undefined);

    const saved = await updateStorefrontSettings({
      shop: { title: 'Bags' },
      heartColor: 'javascript:alert(1)',
      unknownField: 'drop me',
    });

    expect(saved.shop.title).toBe('Bags');
    expect(saved.shop.showCords).toBe(true);
    expect(saved.heartColor).toBe('#C8102E');
    expect(saved).not.toHaveProperty('unknownField');
    expect(saveMock).toHaveBeenCalledWith(saved);
  });

  it('rejects non-object and malformed input before saving', async () => {
    await expect(updateStorefrontSettings(null)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    await expect(
      updateStorefrontSettings({ shop: { showCords: 'yes' } }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(saveMock).not.toHaveBeenCalled();
  });
});
