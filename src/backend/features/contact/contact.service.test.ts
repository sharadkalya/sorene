import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/integrations/email/email-client', () => ({
  sendContactEmail: vi.fn(),
}));

import { sendContactEmail } from '@/backend/integrations/email/email-client';
import { submitContactMessage } from './contact.service';

const sendContactEmailMock = vi.mocked(sendContactEmail);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('submitContactMessage', () => {
  it('rejects invalid input without emailing', async () => {
    await expect(
      submitContactMessage({ name: 'J', email: 'not-an-email', message: 'short' }),
    ).rejects.toMatchObject({
      name: 'AppError',
      code: 'VALIDATION_ERROR',
      status: 400,
    });
    expect(sendContactEmailMock).not.toHaveBeenCalled();
  });

  it('normalizes the input and sends the contact email', async () => {
    const result = await submitContactMessage({
      name: '  Jane Doe  ',
      email: '  Jane@Example.com ',
      message: '  I have a question about my order.  ',
    });

    expect(sendContactEmailMock).toHaveBeenCalledWith({
      name: 'Jane Doe',
      email: 'jane@example.com',
      message: 'I have a question about my order.',
    });
    expect(result.message).toContain('Thank you');
  });

  it('returns a user-safe error when email delivery fails', async () => {
    sendContactEmailMock.mockRejectedValue(new Error('provider secret detail'));

    await expect(
      submitContactMessage({
        name: 'Jane Doe',
        email: 'jane@example.com',
        message: 'I have a question about my order.',
      }),
    ).rejects.toMatchObject({
      name: 'AppError',
      code: 'UPSTREAM_ERROR',
      status: 502,
      message: 'We could not send your message right now. Please try again later.',
    });
  });
});
