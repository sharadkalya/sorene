import { z } from 'zod';
import {
  WAITLIST_EMAIL_MESSAGE,
  WAITLIST_EMAIL_PATTERN,
  WAITLIST_EMPTY_MESSAGE,
  WAITLIST_WHATSAPP_MESSAGE,
  WAITLIST_WHATSAPP_PATTERN,
  countWhatsAppDigits,
} from '@/common/waitlist';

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

export function formatIssues(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join('; ');
}
