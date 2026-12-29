import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./subscriber.repository', () => ({
  upsertSubscriber: vi.fn(),
  listSubscribers: vi.fn(),
}));

vi.mock('@/backend/features/notifications/notifications.service', () => ({
  sendNotifications: vi.fn(),
}));

import { upsertSubscriber, listSubscribers } from './subscriber.repository';
import { sendNotifications } from '@/backend/features/notifications/notifications.service';
import { AppError } from '@/backend/errors';
import { getSubscribers, joinWaitlist, registerInterest } from './subscriber.service';

const upsertSubscriberMock = vi.mocked(upsertSubscriber);
const listSubscribersMock = vi.mocked(listSubscribers);
const sendNotificationsMock = vi.mocked(sendNotifications);

const subscriber = {
  id: '1',
  name: 'Jane Doe',
  email: 'jane@example.com',
  whatsapp: '',
  discountCode: 'SORVENE-ABC123',
  count: 1,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

beforeEach(() => {
  vi.clearAllMocks();
  upsertSubscriberMock.mockResolvedValue({ subscriber, created: true });
  sendNotificationsMock.mockResolvedValue();
});

describe('registerInterest', () => {
  it('throws a validation error for invalid input', async () => {
    await expect(registerInterest({ name: 'J', email: 'nope' })).rejects.toMatchObject({
      name: 'AppError',
      code: 'VALIDATION_ERROR',
      status: 400,
    });
    expect(upsertSubscriberMock).not.toHaveBeenCalled();
  });

  it('creates a subscriber and sends notifications', async () => {
    const result = await registerInterest({ name: 'Jane Doe', email: 'Jane@Example.com' });

    expect(result.created).toBe(true);
    expect(upsertSubscriberMock).toHaveBeenCalledWith({
      name: 'Jane Doe',
      email: 'jane@example.com',
      discountCode: expect.stringMatching(/^SORVENE-[A-Z2-9]{6}$/),
    });
    expect(sendNotificationsMock).toHaveBeenCalledWith({
      type: 'stay-tuned',
      name: 'Jane Doe',
      email: 'jane@example.com',
      discountCode: expect.stringMatching(/^SORVENE-[A-Z2-9]{6}$/),
    });
  });

  it('does not notify again for an existing subscriber', async () => {
    upsertSubscriberMock.mockResolvedValue({
      subscriber: { ...subscriber, count: 2 },
      created: false,
    });

    const result = await registerInterest({ name: 'Jane Doe', email: 'jane@example.com' });
    expect(result.created).toBe(false);
    expect(sendNotificationsMock).not.toHaveBeenCalled();
  });

  it('still succeeds when notifications fail (subscriber is persisted first)', async () => {
    sendNotificationsMock.mockRejectedValue(new Error('provider down'));

    await expect(
      registerInterest({ name: 'Jane Doe', email: 'jane@example.com' }),
    ).resolves.toMatchObject({ created: true });
  });

  it('propagates persistence failures', async () => {
    upsertSubscriberMock.mockRejectedValue(new Error('db down'));
    await expect(
      registerInterest({ name: 'Jane Doe', email: 'jane@example.com' }),
    ).rejects.toThrow('db down');
    expect(sendNotificationsMock).not.toHaveBeenCalled();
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
    expect(upsertSubscriberMock).not.toHaveBeenCalled();
  });

  it('normalizes and saves an email signup', async () => {
    await expect(joinWaitlist({ email: '  Jane@Example.com ', whatsapp: '' })).resolves.toEqual({
      saved: true,
    });
    expect(upsertSubscriberMock).toHaveBeenCalledWith({
      email: 'jane@example.com',
      whatsapp: undefined,
    });
    expect(sendNotificationsMock).toHaveBeenCalledWith({
      type: 'waitlist',
      email: 'jane@example.com',
      whatsapp: undefined,
    });
  });

  it('saves a WhatsApp-only signup', async () => {
    await joinWaitlist({ email: '', whatsapp: '+91 98765 43210' });
    expect(upsertSubscriberMock).toHaveBeenCalledWith({
      email: undefined,
      whatsapp: '+91 98765 43210',
    });
    expect(sendNotificationsMock).toHaveBeenCalledWith({
      type: 'waitlist',
      email: undefined,
      whatsapp: '+91 98765 43210',
    });
  });

  it('does not notify again for a retried signup', async () => {
    upsertSubscriberMock.mockResolvedValue({
      subscriber: { ...subscriber, count: 2 },
      created: false,
    });

    await expect(joinWaitlist({ email: 'jane@example.com' })).resolves.toEqual({ saved: true });
    expect(sendNotificationsMock).not.toHaveBeenCalled();
  });

  it('propagates persistence failures without notifying', async () => {
    upsertSubscriberMock.mockRejectedValue(new Error('db down'));
    await expect(joinWaitlist({ email: 'jane@example.com' })).rejects.toThrow('db down');
    expect(sendNotificationsMock).not.toHaveBeenCalled();
  });

  it('still succeeds when notifications fail (signup is persisted first)', async () => {
    sendNotificationsMock.mockRejectedValue(new Error('provider down'));

    await expect(joinWaitlist({ email: 'jane@example.com' })).resolves.toEqual({ saved: true });
  });
});

describe('getSubscribers', () => {
  it('delegates to the repository', async () => {
    const records = [{ id: '1', name: 'Jane', email: 'jane@example.com' }];
    listSubscribersMock.mockResolvedValue(records as never);

    await expect(getSubscribers()).resolves.toBe(records);
    expect(listSubscribersMock).toHaveBeenCalledTimes(1);
  });
});

describe('AppError import sanity', () => {
  it('exports the typed error used by the service', () => {
    expect(new AppError('CONFLICT', 'dup').code).toBe('CONFLICT');
  });
});
