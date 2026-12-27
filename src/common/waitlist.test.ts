import { describe, expect, it } from 'vitest';
import {
  WAITLIST_EMAIL_MESSAGE,
  WAITLIST_EMPTY_MESSAGE,
  WAITLIST_WHATSAPP_MESSAGE,
  validateWaitlistFields,
} from './waitlist';

describe('validateWaitlistFields', () => {
  it('accepts an email, a WhatsApp number, or both', () => {
    expect(validateWaitlistFields('jane@example.com', '')).toBe('');
    expect(validateWaitlistFields('', '+91 98765 43210')).toBe('');
    expect(validateWaitlistFields('jane@example.com', '9876543210')).toBe('');
  });

  it('requires at least one field', () => {
    expect(validateWaitlistFields('', '')).toBe(WAITLIST_EMPTY_MESSAGE);
  });

  it('rejects a malformed email', () => {
    expect(validateWaitlistFields('not-an-email', '')).toBe(WAITLIST_EMAIL_MESSAGE);
  });

  it('rejects short or malformed WhatsApp numbers', () => {
    expect(validateWaitlistFields('', '12345')).toBe(WAITLIST_WHATSAPP_MESSAGE);
    expect(validateWaitlistFields('', '1234567890123456')).toBe(WAITLIST_WHATSAPP_MESSAGE);
    expect(validateWaitlistFields('', 'phone-9876543210')).toBe(WAITLIST_WHATSAPP_MESSAGE);
  });
});
