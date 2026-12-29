import { AppError } from '@/backend/errors';
import { waitlistInputSchema } from '@/common/waitlist';
import { sendNotifications } from '@/backend/features/notifications/notifications.service';
import type { SignupNotification } from '@/backend/features/notifications/notification.types';
import { listSubscribers, upsertSubscriber } from './subscriber.repository';
import { formatIssues, subscriberInputSchema } from './subscriber.validation';

const DISCOUNT_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface RegisterInterestResult {
  created: boolean;
  message: string;
}

export interface JoinWaitlistResult {
  saved: true;
}

/**
 * Register (or re-register) interest from the stay-tuned form.
 *
 * Notifications are best effort: the signup is persisted first, so a delivery
 * failure is logged but does not fail the request (retrying would otherwise
 * double-count interest).
 */
export async function registerInterest(input: unknown): Promise<RegisterInterestResult> {
  const parsed = subscriberInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError('VALIDATION_ERROR', formatIssues(parsed.error));
  }

  const { name, email } = parsed.data;
  const discountCode = generateDiscountCode();
  const { created } = await upsertSubscriber({ name, email, discountCode });
  if (created) {
    await notifyBestEffort({ type: 'stay-tuned', name, email, discountCode });
  }

  return {
    created,
    message: 'Thank you for your interest! Check your email for your exclusive discount code.',
  };
}

/** Validate and persist a landing-page waitlist signup. */
export async function joinWaitlist(input: unknown): Promise<JoinWaitlistResult> {
  const parsed = waitlistInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError('VALIDATION_ERROR', formatIssues(parsed.error));
  }

  const { created } = await upsertSubscriber({
    email: parsed.data.email,
    whatsapp: parsed.data.whatsapp,
  });
  if (created) {
    await notifyBestEffort({
      type: 'waitlist',
      email: parsed.data.email,
      whatsapp: parsed.data.whatsapp,
    });
  }

  return { saved: true };
}

async function notifyBestEffort(notification: SignupNotification): Promise<void> {
  try {
    await sendNotifications(notification);
  } catch (error) {
    console.error('Failed to send signup notifications', { error });
  }
}

export async function getSubscribers() {
  return listSubscribers();
}

function generateDiscountCode(): string {
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += DISCOUNT_ALPHABET[Math.floor(Math.random() * DISCOUNT_ALPHABET.length)];
  }
  return `SORVENE-${suffix}`;
}
