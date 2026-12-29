import { describe, expect, it } from 'vitest';
import {
  WAITLIST_EMAIL_MESSAGE,
  WAITLIST_EMPTY_MESSAGE,
  WAITLIST_WHATSAPP_MESSAGE,
  validateWaitlistFields,
  waitlistInputSchema,
} from './waitlist';

function firstIssueMessage(input: unknown): string {
  const result = waitlistInputSchema.safeParse(input);
  expect(result.success).toBe(false);
  return result.success ? '' : (result.error.issues[0]?.message ?? '');
}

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

describe('waitlistInputSchema', () => {
  it('trims and lowercases email input', () => {
    const result = waitlistInputSchema.safeParse({ email: '  Jane.Doe@Example.COM ' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ email: 'jane.doe@example.com', whatsapp: undefined });
    }
  });

  it('trims WhatsApp input', () => {
    const result = waitlistInputSchema.safeParse({ whatsapp: ' +91 98765 43210 ' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ email: undefined, whatsapp: '+91 98765 43210' });
    }
  });

  it('accepts both fields and normalizes them', () => {
    const result = waitlistInputSchema.safeParse({
      email: ' Jane@Example.com ',
      whatsapp: '9876543210',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ email: 'jane@example.com', whatsapp: '9876543210' });
    }
  });

  it('reports the shared messages for invalid input', () => {
    expect(firstIssueMessage({})).toBe(WAITLIST_EMPTY_MESSAGE);
    expect(firstIssueMessage({ email: '  ', whatsapp: '  ' })).toBe(WAITLIST_EMPTY_MESSAGE);
    expect(firstIssueMessage({ email: 'not-an-email' })).toBe(WAITLIST_EMAIL_MESSAGE);
    expect(firstIssueMessage({ whatsapp: '12345' })).toBe(WAITLIST_WHATSAPP_MESSAGE);
    expect(firstIssueMessage({ whatsapp: 'abc9876543210' })).toBe(WAITLIST_WHATSAPP_MESSAGE);
  });

  it('enforces field length and type limits', () => {
    expect(waitlistInputSchema.safeParse({ email: `${'a'.repeat(250)}@e.com` }).success).toBe(false);
    expect(waitlistInputSchema.safeParse({ whatsapp: '1'.repeat(31) }).success).toBe(false);
    expect(waitlistInputSchema.safeParse({ email: 123 }).success).toBe(false);
  });
});
