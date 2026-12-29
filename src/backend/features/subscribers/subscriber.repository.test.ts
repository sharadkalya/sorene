import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/integrations/database/connection', () => ({
  getMongoConnection: vi.fn(),
}));

vi.mock('@/backend/integrations/database/models/Subscriber', () => ({
  default: { findOneAndUpdate: vi.fn(), find: vi.fn() },
}));

import { getMongoConnection } from '@/backend/integrations/database/connection';
import SubscriberModel from '@/backend/integrations/database/models/Subscriber';
import { listSubscribers, upsertSubscriber } from './subscriber.repository';

const getMongoConnectionMock = vi.mocked(getMongoConnection);
const findOneAndUpdateMock = vi.mocked(SubscriberModel.findOneAndUpdate);
const findMock = vi.mocked(SubscriberModel.find);

function fakeDoc(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    _id: { toString: () => '1' },
    name: 'Jane Doe',
    email: 'jane@example.com',
    whatsapp: '+91 98765 43210',
    discountCode: 'SORVENE-ABC123',
    count: 1,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('upsertSubscriber', () => {
  it('requires an email or WhatsApp number before connecting', async () => {
    await expect(upsertSubscriber({ name: 'Jane Doe' })).rejects.toThrow(
      'needs an email or a WhatsApp number',
    );
    expect(getMongoConnectionMock).not.toHaveBeenCalled();
  });

  it('connects to the database before querying', async () => {
    findOneAndUpdateMock.mockResolvedValue({
      value: fakeDoc(),
      lastErrorObject: { upserted: '1' },
    } as never);

    await upsertSubscriber({
      name: 'Jane Doe',
      email: 'jane@example.com',
      discountCode: 'SORVENE-ABC123',
    });

    expect(getMongoConnectionMock).toHaveBeenCalledTimes(1);
  });

  it('reports created=true for a new subscriber (upsert)', async () => {
    findOneAndUpdateMock.mockResolvedValue({
      value: fakeDoc(),
      lastErrorObject: { upserted: '1' },
    } as never);

    const result = await upsertSubscriber({
      name: 'Jane Doe',
      email: 'jane@example.com',
      discountCode: 'SORVENE-ABC123',
    });

    expect(result.created).toBe(true);
    expect(result.subscriber.email).toBe('jane@example.com');
    expect(result.subscriber.whatsapp).toBe('+91 98765 43210');
    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { email: 'jane@example.com' },
      {
        $set: { name: 'Jane Doe', email: 'jane@example.com', discountCode: 'SORVENE-ABC123' },
        $inc: { count: 1 },
      },
      expect.objectContaining({ upsert: true, includeResultMetadata: true }),
    );
  });

  it('upserts by WhatsApp and does not overwrite existing fields', async () => {
    findOneAndUpdateMock.mockResolvedValue({
      value: fakeDoc({ name: undefined, email: undefined, whatsapp: '9876543210' }),
      lastErrorObject: { upserted: '1' },
    } as never);

    const result = await upsertSubscriber({ whatsapp: '9876543210' });

    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      { whatsapp: '9876543210' },
      { $set: { whatsapp: '9876543210' }, $inc: { count: 1 } },
      expect.objectContaining({ upsert: true }),
    );
    expect(result.subscriber.name).toBe('');
    expect(result.subscriber.email).toBe('');
    expect(result.subscriber.whatsapp).toBe('9876543210');
  });

  it('reports created=false when the subscriber already existed', async () => {
    findOneAndUpdateMock.mockResolvedValue({
      value: fakeDoc({ count: 2 }),
      lastErrorObject: {},
    } as never);

    const result = await upsertSubscriber({
      name: 'Jane Doe',
      email: 'jane@example.com',
      discountCode: 'SORVENE-ABC123',
    });

    expect(result.created).toBe(false);
    expect(result.subscriber.count).toBe(2);
  });
});

describe('listSubscribers', () => {
  it('connects to the database and returns mapped records sorted by the query', async () => {
    const sortMock = vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue([fakeDoc()]) });
    findMock.mockReturnValue({ sort: sortMock } as never);

    const result = await listSubscribers();

    expect(getMongoConnectionMock).toHaveBeenCalledTimes(1);
    expect(sortMock).toHaveBeenCalledWith({ createdAt: -1 });
    expect(result).toEqual([
      {
        id: '1',
        name: 'Jane Doe',
        email: 'jane@example.com',
        whatsapp: '+91 98765 43210',
        discountCode: 'SORVENE-ABC123',
        count: 1,
        createdAt: new Date('2026-01-01').toISOString(),
        updatedAt: new Date('2026-01-01').toISOString(),
      },
    ]);
  });
});
