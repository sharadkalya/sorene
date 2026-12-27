import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/integrations/database/connection', () => ({
  getMongoConnection: vi.fn(),
}));

vi.mock('@/backend/integrations/database/models/WaitlistEntry', () => ({
  default: { findOneAndUpdate: vi.fn() },
}));

import { getMongoConnection } from '@/backend/integrations/database/connection';
import WaitlistEntryModel from '@/backend/integrations/database/models/WaitlistEntry';
import { upsertWaitlistEntry } from './waitlist.repository';

const getMongoConnectionMock = vi.mocked(getMongoConnection);
const findOneAndUpdateMock = vi.mocked(WaitlistEntryModel.findOneAndUpdate);

function fakeDoc(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    _id: { toString: () => 'entry-1' },
    email: 'jane@example.com',
    whatsapp: '+91 98765 43210',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('upsertWaitlistEntry', () => {
  it('requires at least one contact method before connecting', async () => {
    await expect(upsertWaitlistEntry({})).rejects.toThrow('needs an email or a WhatsApp number');
    expect(getMongoConnectionMock).not.toHaveBeenCalled();
  });

  it('upserts by email and sets the WhatsApp number when provided', async () => {
    findOneAndUpdateMock.mockResolvedValue(fakeDoc() as never);

    const result = await upsertWaitlistEntry({
      email: 'jane@example.com',
      whatsapp: '+91 98765 43210',
    });

    expect(getMongoConnectionMock).toHaveBeenCalledTimes(1);
    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { email: 'jane@example.com' },
      { $set: { email: 'jane@example.com', whatsapp: '+91 98765 43210' } },
      expect.objectContaining({ new: true, upsert: true, runValidators: true }),
    );
    expect(result).toEqual({
      id: 'entry-1',
      email: 'jane@example.com',
      whatsapp: '+91 98765 43210',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('upserts by WhatsApp when no email is provided', async () => {
    findOneAndUpdateMock.mockResolvedValue(
      fakeDoc({ email: undefined, whatsapp: '9876543210' }) as never,
    );

    const result = await upsertWaitlistEntry({ whatsapp: '9876543210' });

    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { whatsapp: '9876543210' },
      { $set: { whatsapp: '9876543210' } },
      expect.objectContaining({ upsert: true }),
    );
    expect(result.email).toBe('');
    expect(result.whatsapp).toBe('9876543210');
  });

  it('throws when the model does not return a saved entry', async () => {
    findOneAndUpdateMock.mockResolvedValue(null as never);
    await expect(
      upsertWaitlistEntry({ email: 'jane@example.com' }),
    ).rejects.toThrow('was not saved');
  });
});
