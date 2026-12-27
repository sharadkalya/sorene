import { AppError } from '@/backend/errors';
import { upsertWaitlistEntry } from './waitlist.repository';
import { formatIssues, waitlistInputSchema } from './waitlist.validation';

export interface JoinWaitlistResult {
  saved: true;
}

/** Validate and persist a landing-page waitlist signup. */
export async function joinWaitlist(input: unknown): Promise<JoinWaitlistResult> {
  const parsed = waitlistInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError('VALIDATION_ERROR', formatIssues(parsed.error));
  }

  await upsertWaitlistEntry({
    email: parsed.data.email,
    whatsapp: parsed.data.whatsapp,
  });

  return { saved: true };
}
