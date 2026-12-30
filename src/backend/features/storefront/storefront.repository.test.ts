import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/integrations/database/connection', () => ({
  getMongoConnection: vi.fn(),
}));

vi.mock('@/backend/integrations/database/models/StorefrontSettings', () => ({
  default: { findOne: vi.fn(), updateOne: vi.fn(), create: vi.fn() },
}));

import { getMongoConnection } from '@/backend/integrations/database/connection';
import StorefrontSettingsModel from '@/backend/integrations/database/models/StorefrontSettings';
import { getSavedStorefrontSettings, saveStorefrontSettings } from './storefront.repository';
import { defaultSettings } from '@/lib/storefront/settings';

const getMongoConnectionMock = vi.mocked(getMongoConnection);
const findOneMock = vi.mocked(StorefrontSettingsModel.findOne);
const updateOneMock = vi.mocked(StorefrontSettingsModel.updateOne);
const createMock = vi.mocked(StorefrontSettingsModel.create);

beforeEach(() => {
  vi.clearAllMocks();
});

describe('getSavedStorefrontSettings', () => {
  it('connects before reading and returns null when no document exists', async () => {
    const exec = vi.fn().mockResolvedValue(null);
    findOneMock.mockReturnValue({ lean: () => ({ exec }) } as never);

    await expect(getSavedStorefrontSettings()).resolves.toBeNull();
    expect(getMongoConnectionMock).toHaveBeenCalledTimes(1);
  });

  it('returns the saved settings object', async () => {
    const exec = vi.fn().mockResolvedValue({ settings: { shop: { title: 'Bags' } } });
    findOneMock.mockReturnValue({ lean: () => ({ exec }) } as never);

    await expect(getSavedStorefrontSettings()).resolves.toEqual({ shop: { title: 'Bags' } });
  });
});

describe('saveStorefrontSettings', () => {
  it('updates the single existing document', async () => {
    const exec = vi.fn().mockResolvedValue({ _id: 'settings-1' });
    findOneMock.mockReturnValue({ select: () => ({ exec }) } as never);
    updateOneMock.mockReturnValue({ exec: vi.fn().mockResolvedValue({}) } as never);

    await saveStorefrontSettings(defaultSettings);

    expect(updateOneMock).toHaveBeenCalledWith(
      { _id: 'settings-1' },
      { $set: { settings: defaultSettings } },
    );
    expect(createMock).not.toHaveBeenCalled();
  });

  it('creates the document when none exists yet', async () => {
    const selectExec = vi.fn().mockResolvedValue(null);
    findOneMock.mockReturnValue({ select: () => ({ exec: selectExec }) } as never);
    createMock.mockResolvedValue({} as never);

    await saveStorefrontSettings(defaultSettings);

    expect(createMock).toHaveBeenCalledWith({ settings: defaultSettings });
    expect(updateOneMock).not.toHaveBeenCalled();
  });
});
