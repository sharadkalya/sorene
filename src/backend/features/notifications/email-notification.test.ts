import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/common/env', () => ({
  getAdminNotificationEmail: () => 'admin@example.com',
}));

vi.mock('@/backend/integrations/email/email-client', () => ({
  sendAdminSignupNotificationEmail: vi.fn(),
  sendStayTunedEmail: vi.fn(),
  sendWaitlistConfirmationEmail: vi.fn(),
}));

import {
  sendAdminSignupNotificationEmail,
  sendStayTunedEmail,
  sendWaitlistConfirmationEmail,
} from '@/backend/integrations/email/email-client';
import { sendEmailNotification } from './email-notification';

const sendAdminMock = vi.mocked(sendAdminSignupNotificationEmail);
const sendStayTunedMock = vi.mocked(sendStayTunedEmail);
const sendWaitlistMock = vi.mocked(sendWaitlistConfirmationEmail);

beforeEach(() => {
  vi.clearAllMocks();
  sendAdminMock.mockResolvedValue();
  sendStayTunedMock.mockResolvedValue();
  sendWaitlistMock.mockResolvedValue();
});

describe('sendEmailNotification', () => {
  it('sends a waitlist confirmation and an admin notification', async () => {
    await sendEmailNotification({
      type: 'waitlist',
      email: 'jane@example.com',
      whatsapp: '+91 98765 43210',
    });

    expect(sendWaitlistMock).toHaveBeenCalledWith({
      name: undefined,
      email: 'jane@example.com',
    });
    expect(sendStayTunedMock).not.toHaveBeenCalled();
    expect(sendAdminMock).toHaveBeenCalledWith({
      adminEmail: 'admin@example.com',
      name: undefined,
      email: 'jane@example.com',
      whatsapp: '+91 98765 43210',
      discountCode: undefined,
    });
  });

  it('sends the discount email for a stay-tuned subscriber and notifies the admin', async () => {
    await sendEmailNotification({
      type: 'stay-tuned',
      name: 'Jane Doe',
      email: 'jane@example.com',
      discountCode: 'SORVENE-ABC123',
    });

    expect(sendStayTunedMock).toHaveBeenCalledWith({
      name: 'Jane Doe',
      email: 'jane@example.com',
      discountCode: 'SORVENE-ABC123',
    });
    expect(sendWaitlistMock).not.toHaveBeenCalled();
    expect(sendAdminMock).toHaveBeenCalledWith({
      adminEmail: 'admin@example.com',
      name: 'Jane Doe',
      email: 'jane@example.com',
      whatsapp: undefined,
      discountCode: 'SORVENE-ABC123',
    });
  });

  it('notifies only the admin when no subscriber email was provided', async () => {
    await sendEmailNotification({ type: 'waitlist', whatsapp: '9876543210' });

    expect(sendWaitlistMock).not.toHaveBeenCalled();
    expect(sendStayTunedMock).not.toHaveBeenCalled();
    expect(sendAdminMock).toHaveBeenCalledTimes(1);
  });

  it('still attempts the admin email when the subscriber email fails', async () => {
    sendWaitlistMock.mockRejectedValue(new Error('user email failed'));

    await expect(
      sendEmailNotification({ type: 'waitlist', email: 'jane@example.com' }),
    ).rejects.toThrow('user email failed');
    expect(sendAdminMock).toHaveBeenCalledTimes(1);
  });
});
