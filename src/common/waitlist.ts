import { z } from 'zod';

/** Shared waitlist validation used by the API schema and the browser form. */
export const WAITLIST_EMPTY_MESSAGE = 'Please add an email or a WhatsApp number.';
export const WAITLIST_EMAIL_MESSAGE = 'Please check the email address.';
export const WAITLIST_WHATSAPP_MESSAGE =
  'Please check the number. It needs at least 10 digits.';

export const WAITLIST_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const WAITLIST_WHATSAPP_PATTERN = /^[+\d][\d\s-]*$/;

export function countWhatsAppDigits(value: string): number {
  return value.replace(/\D/g, '').length;
}

export const waitlistInputSchema = z
  .object({
    email: z.string().trim().max(254, 'Email address is too long').optional().default(''),
    whatsapp: z.string().trim().max(30, 'WhatsApp number is too long').optional().default(''),
  })
  .superRefine((value, ctx) => {
    if (!value.email && !value.whatsapp) {
      ctx.addIssue({
        code: 'custom',
        message: WAITLIST_EMPTY_MESSAGE,
        path: ['email'],
      });
      return;
    }

    if (value.email && !WAITLIST_EMAIL_PATTERN.test(value.email)) {
      ctx.addIssue({
        code: 'custom',
        message: WAITLIST_EMAIL_MESSAGE,
        path: ['email'],
      });
    }

    if (value.whatsapp) {
      const digits = countWhatsAppDigits(value.whatsapp);
      if (!WAITLIST_WHATSAPP_PATTERN.test(value.whatsapp) || digits < 10 || digits > 15) {
        ctx.addIssue({
          code: 'custom',
          message: WAITLIST_WHATSAPP_MESSAGE,
          path: ['whatsapp'],
        });
      }
    }
  })
  .transform((value) => ({
    email: value.email ? value.email.toLowerCase() : undefined,
    whatsapp: value.whatsapp || undefined,
  }));

export type WaitlistInput = z.infer<typeof waitlistInputSchema>;

export function validateWaitlistFields(email: string, whatsapp: string): string {
  const result = waitlistInputSchema.safeParse({ email, whatsapp });
  if (result.success) return '';
  return result.error.issues[0]?.message ?? WAITLIST_EMPTY_MESSAGE;
}
