import { AppError } from '@/backend/errors';
import { sendContactEmail } from '@/backend/integrations/email/email-client';
import { contactInputSchema, formatIssues } from './contact.validation';

export interface ContactMessageResult {
  message: string;
}

/** Validate and email a contact form submission to the support inbox. */
export async function submitContactMessage(input: unknown): Promise<ContactMessageResult> {
  const parsed = contactInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError('VALIDATION_ERROR', formatIssues(parsed.error));
  }

  try {
    await sendContactEmail(parsed.data);
  } catch (error) {
    console.error('Failed to send contact email', { error });
    throw new AppError(
      'UPSTREAM_ERROR',
      'We could not send your message right now. Please try again later.',
      { cause: error },
    );
  }

  return {
    message: 'Thank you for contacting Sorvene. We will get back to you soon.',
  };
}
