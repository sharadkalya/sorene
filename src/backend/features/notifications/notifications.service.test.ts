import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  sendEmailNotification: vi.fn(),
  sendWhatsappNotification: vi.fn(),
}));

vi.mock('./email-notification', () => ({
  sendEmailNotification: mocks.sendEmailNotification,
}));

vi.mock('./whatsapp-notification', () => ({
  sendWhatsappNotification: mocks.sendWhatsappNotification,
}));

import { sendNotifications } from './notifications.service';

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('sendNotifications', () => {
  it('calls the email and WhatsApp channels', async () => {
    mocks.sendEmailNotification.mockResolvedValue(undefined);
    mocks.sendWhatsappNotification.mockResolvedValue(undefined);

    const notification = {
      type: 'waitlist' as const,
      email: 'jane@example.com',
      whatsapp: '9876543210',
    };
    await sendNotifications(notification);

    expect(mocks.sendEmailNotification).toHaveBeenCalledWith(notification);
    expect(mocks.sendWhatsappNotification).toHaveBeenCalledWith(notification);
  });

  it('still sends WhatsApp when email fails', async () => {
    mocks.sendEmailNotification.mockRejectedValue(new Error('mail down'));
    mocks.sendWhatsappNotification.mockResolvedValue(undefined);

    await expect(sendNotifications({ type: 'waitlist', email: 'jane@example.com' })).resolves.toBeUndefined();
    expect(mocks.sendWhatsappNotification).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledTimes(1);
  });

  it('still sends email when WhatsApp fails', async () => {
    mocks.sendEmailNotification.mockResolvedValue(undefined);
    mocks.sendWhatsappNotification.mockRejectedValue(new Error('whatsapp down'));

    await expect(sendNotifications({ type: 'waitlist', email: 'jane@example.com' })).resolves.toBeUndefined();
    expect(mocks.sendEmailNotification).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledTimes(1);
  });
});
