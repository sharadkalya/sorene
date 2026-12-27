import { Resend } from 'resend';
import { getResendApiKey } from '@/common/env';
import { SUPPORT_EMAIL } from '@/common/site';
import { getStayTunedEmailTemplate } from './stay-tuned-template';

/**
 * Resend email integration. The client is initialized lazily so importing this
 * module never fails when `RESEND_API_KEY` is missing at build time.
 */

let resendClient: Resend | null = null;

function getClient(): Resend {
  if (!resendClient) {
    resendClient = new Resend(getResendApiKey());
  }
  return resendClient;
}

export interface SendStayTunedEmailParams {
  name: string;
  email: string;
  discountCode: string;
}

export async function sendStayTunedEmail({
  name,
  email,
  discountCode,
}: SendStayTunedEmailParams): Promise<void> {
  const { error } = await getClient().emails.send({
    from: `SORvÈNE <${SUPPORT_EMAIL}>`,
    to: [email],
    subject: 'Welcome to SORvÈNE - Your Exclusive Discount Inside',
    html: getStayTunedEmailTemplate(name, discountCode),
  });

  if (error) {
    throw new Error(`Failed to send email: ${error.message}`, { cause: error });
  }
}

export interface SendContactEmailParams {
  name: string;
  email: string;
  message: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Send a contact form enquiry to the Sorvene support inbox. */
export async function sendContactEmail({ name, email, message }: SendContactEmailParams): Promise<void> {
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeMessage = escapeHtml(message).replaceAll('\n', '<br>');

  const { error } = await getClient().emails.send({
    from: `SORvÈNE <${SUPPORT_EMAIL}>`,
    to: [SUPPORT_EMAIL],
    replyTo: email,
    subject: `New contact enquiry from ${name}`,
    text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
    html: `<p><strong>Name:</strong> ${safeName}</p><p><strong>Email:</strong> ${safeEmail}</p><p><strong>Message:</strong></p><p>${safeMessage}</p>`,
  });

  if (error) {
    throw new Error(`Failed to send contact email: ${error.message}`, { cause: error });
  }
}
