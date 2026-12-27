import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./waitlist.repository', () => ({
  upsertWaitlistEntry: vi.fn(),
}));

import { upsertWaitlistEntry } from './waitlist.repository';
import { joinWaitlist } from './waitlist.service';

const upsertWaitlistEntryMock = vi.mocked(upsertWaitlistEntry);

beforeEach(() => {
  vi.clearAllMocks();
  upsertWaitlistEntryMock.mockResolvedValue({
    id: 'entry-1',
    email: 'jane@example.com',
    whatsapp: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  });
});

describe('joinWaitlist', () => {
  it('rejects invalid input without saving', async () => {
    await expect(joinWaitlist({})).rejects.toMatchObject({
      name: 'AppError',
      code: 'VALIDATION_ERROR',
      status: 400,
    });
    await expect(joinWaitlist({ email: 'bad', whatsapp: '123' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(upsertWaitlistEntryMock).not.toHaveBeenCalled();
  });

  it('normalizes and saves an email signup', async () => {
    await expect(joinWaitlist({ email: '  Jane@Example.com ', whatsapp: '' })).resolves.toEqual({
      saved: true,
    });
    expect(upsertWaitlistEntryMock).toHaveBeenCalledWith({
      email: 'jane@example.com',
      whatsapp: undefined,
    });
  });

  it('saves a WhatsApp-only signup', async () => {
    await joinWaitlist({ email: '', whatsapp: '+91 98765 43210' });
    expect(upsertWaitlistEntryMock).toHaveBeenCalledWith({
      email: undefined,
      whatsapp: '+91 98765 43210',
    });
  });

  it('propagates persistence failures', async () => {
    upsertWaitlistEntryMock.mockRejectedValue(new Error('db down'));
    await expect(joinWaitlist({ email: 'jane@example.com' })).rejects.toThrow('db down');
  });
});
