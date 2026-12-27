import { describe, expect, it } from 'vitest';
import {
  WAITLIST_EMAIL_MESSAGE,
  WAITLIST_EMPTY_MESSAGE,
  WAITLIST_WHATSAPP_MESSAGE,
} from '@/common/waitlist';
import { waitlistInputSchema } from './waitlist.validation';

function firstIssueMessage(input: unknown): string | undefined {
  const result = waitlistInputSchema.safeParse(input);
  return result.success ? undefined : result.error.issues[0]?.message;
}

describe('waitlistInputSchema', () => {
  it('accepts and normalizes an email-only signup', () => {
    const result = waitlistInputSchema.safeParse({ email: '  Jane.Doe@Example.COM ' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ email: 'jane.doe@example.com', whatsapp: undefined });
    }
  });

  it('accepts a WhatsApp-only signup', () => {
    const result = waitlistInputSchema.safeParse({ whatsapp: ' +91 98765 43210 ' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ email: undefined, whatsapp: '+91 98765 43210' });
    }
  });

  it('accepts both fields', () => {
    const result = waitlistInputSchema.safeParse({
      email: 'jane@example.com',
      whatsapp: '9876543210',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ email: 'jane@example.com', whatsapp: '9876543210' });
    }
  });

  it('rejects an empty signup', () => {
    expect(firstIssueMessage({})).toBe(WAITLIST_EMPTY_MESSAGE);
    expect(firstIssueMessage({ email: '  ', whatsapp: '  ' })).toBe(WAITLIST_EMPTY_MESSAGE);
  });

  it('rejects a malformed email', () => {
    expect(firstIssueMessage({ email: 'not-an-email' })).toBe(WAITLIST_EMAIL_MESSAGE);
  });

  it('rejects short, long, or malformed WhatsApp numbers', () => {
    expect(firstIssueMessage({ whatsapp: '12345' })).toBe(WAITLIST_WHATSAPP_MESSAGE);
    expect(firstIssueMessage({ whatsapp: '1234567890123456' })).toBe(WAITLIST_WHATSAPP_MESSAGE);
    expect(firstIssueMessage({ whatsapp: 'abc9876543210' })).toBe(WAITLIST_WHATSAPP_MESSAGE);
  });

  it('rejects oversized values and non-string fields', () => {
    expect(waitlistInputSchema.safeParse({ email: `${'a'.repeat(250)}@e.com` }).success).toBe(
      false,
    );
    expect(waitlistInputSchema.safeParse({ whatsapp: '1'.repeat(31) }).success).toBe(false);
    expect(waitlistInputSchema.safeParse({ email: 123 }).success).toBe(false);
  });
});
