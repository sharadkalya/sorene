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

export function validateWaitlistFields(email: string, whatsapp: string): string {
  if (!email && !whatsapp) {
    return WAITLIST_EMPTY_MESSAGE;
  }
  if (email && !WAITLIST_EMAIL_PATTERN.test(email)) {
    return WAITLIST_EMAIL_MESSAGE;
  }
  if (whatsapp) {
    const digits = countWhatsAppDigits(whatsapp);
    if (!WAITLIST_WHATSAPP_PATTERN.test(whatsapp) || digits < 10 || digits > 15) {
      return WAITLIST_WHATSAPP_MESSAGE;
    }
  }
  return '';
}
