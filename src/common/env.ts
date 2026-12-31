/**
 * Centralized, lazily-evaluated access to environment configuration.
 *
 * Reading lazily (instead of at module load) ensures both `next build` and
 * runtime see the correct process environment, and lets integrations fail
 * with a clear message exactly at the point where the value is needed.
 */

import { DEFAULT_IMAGE_WEBP_QUALITY } from './media';
import { isValidGstin } from './pricing';
import { SITE_DOMAIN, SUPPORT_EMAIL } from './site';

function readRequired(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

/** MongoDB Atlas connection string. */
export function getMongoUri(): string {
  return readRequired('MONGODB_URI');
}

/** Resend API key used by the email integration. */
export function getResendApiKey(): string {
  return readRequired('RESEND_API_KEY');
}

/** Inbox that receives admin signup notifications. Defaults to the support inbox. */
export function getAdminNotificationEmail(): string {
  const value = process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
  return value || SUPPORT_EMAIL;
}

/** Public base URL of the site (no trailing slash). Used for SEO metadata and the sitemap. */
export function getSiteUrl(): string {
  const value = process.env.NEXT_PUBLIC_SITE_URL?.trim() || `https://${SITE_DOMAIN}`;
  return value.replace(/\/+$/, '');
}

export type AnalyticsEnvironment = 'local' | 'staging' | 'production';

/** Public Google Tag Manager container id. GTM is disabled when unset. */
export function getGtmId(): string | undefined {
  const value = process.env.NEXT_PUBLIC_GTM_ID?.trim();
  return value || undefined;
}

/** Environment label attached to every analytics event so shared GTM traffic can be filtered. */
export function getAnalyticsEnvironment(): AnalyticsEnvironment {
  const vercelEnv = process.env.NEXT_PUBLIC_VERCEL_ENV?.trim().toLowerCase();
  if (vercelEnv === 'production') return 'production';
  if (vercelEnv === 'preview' || vercelEnv === 'staging') return 'staging';
  if (vercelEnv === 'development') return 'local';
  return process.env.NODE_ENV === 'production' ? 'production' : 'local';
}

/** Admin login username. Admin login is disabled when unset. */
export function getAdminUsername(): string | undefined {
  return process.env.ADMIN_USERNAME?.trim() || undefined;
}

/** Admin login password. Admin login is disabled when unset. */
export function getAdminPassword(): string | undefined {
  return process.env.ADMIN_PASSWORD?.trim() || undefined;
}

/** Secret used to sign admin session cookies. */
export function getAdminSessionSecret(): string {
  return readRequired('ADMIN_SESSION_SECRET');
}

/** Cloudflare account ID used to build the R2 endpoint. */
export function getR2AccountId(): string {
  return readRequired('CLOUDFLARE_ACCOUNT_ID');
}

/** R2 S3-compatible API access key ID. */
export function getR2AccessKeyId(): string {
  return readRequired('R2_ACCESS_KEY_ID');
}

/** R2 S3-compatible API secret access key. */
export function getR2SecretAccessKey(): string {
  return readRequired('R2_SECRET_ACCESS_KEY');
}

/** R2 bucket that stores product media. */
export function getR2BucketName(): string {
  return readRequired('R2_BUCKET_NAME');
}

/** Public base URL that serves objects from the R2 bucket. */
export function getR2PublicUrl(): string {
  return readRequired('R2_PUBLIC_URL');
}

/** Origin of the public media base URL, or undefined when it is unset or invalid. */
export function getR2PublicOrigin(): string | undefined {
  const value = process.env.R2_PUBLIC_URL?.trim();
  if (!value) return undefined;
  try {
    return new URL(value).origin;
  } catch {
    return undefined;
  }
}

/** WebP quality used for generated image variants (1-100). Defaults to 85. */
export function getImageWebpQuality(): number {
  const raw = process.env.IMAGE_WEBP_QUALITY?.trim();
  if (!raw) return DEFAULT_IMAGE_WEBP_QUALITY;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 100) {
    throw new Error('Invalid IMAGE_WEBP_QUALITY: expected an integer between 1 and 100');
  }
  return value;
}

/** Secret used to sign customer session cookies. */
export function getCustomerSessionSecret(): string {
  return readRequired('CUSTOMER_SESSION_SECRET');
}

/** Firebase project ID used by the Admin SDK to verify phone-auth tokens. */
export function getFirebaseProjectId(): string {
  const value =
    process.env.FIREBASE_PROJECT_ID?.trim() || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  if (!value) {
    throw new Error('Missing required environment variable: FIREBASE_PROJECT_ID');
  }
  return value;
}

/** Firebase service-account client email used by the Admin SDK. */
export function getFirebaseClientEmail(): string {
  return readRequired('FIREBASE_CLIENT_EMAIL');
}

/** Firebase service-account private key used by the Admin SDK. */
export function getFirebasePrivateKey(): string {
  return readRequired('FIREBASE_PRIVATE_KEY');
}

/** WhatsApp Cloud API permanent/system-user access token. */
export function getWhatsAppAccessToken(): string {
  return readRequired('WHATSAPP_ACCESS_TOKEN');
}

/** ID of the WhatsApp sender phone number (Meta test number in development). */
export function getWhatsAppPhoneNumberId(): string {
  const value = readRequired('WHATSAPP_PHONE_NUMBER_ID').trim();
  if (!/^\d{5,25}$/.test(value)) {
    throw new Error('Invalid WHATSAPP_PHONE_NUMBER_ID: expected a numeric ID');
  }
  return value;
}

/** App secret used to verify `X-Hub-Signature-256` on WhatsApp webhooks. */
export function getWhatsAppAppSecret(): string {
  return readRequired('WHATSAPP_APP_SECRET');
}

/** Token Meta echoes back during webhook subscription verification. */
export function getWhatsAppVerifyToken(): string {
  return readRequired('WHATSAPP_VERIFY_TOKEN');
}

/** Graph API version, e.g. `v23.0`. The value is never echoed in errors. */
export function getWhatsAppApiVersion(): string {
  const value = readRequired('WHATSAPP_API_VERSION').trim();
  if (!/^v\d{1,3}\.\d{1,2}$/.test(value)) {
    throw new Error('Invalid WHATSAPP_API_VERSION: expected a Graph API version like "v23.0"');
  }
  return value;
}

/** Active payments provider id (e.g. `razorpay`). Defaults to `razorpay`. */
export function getPaymentProviderId(): string {
  return process.env.PAYMENT_PROVIDER?.trim() || 'razorpay';
}

/** Razorpay API key ID (the public key; also used in Basic auth server-side). */
export function getRazorpayKeyId(): string {
  return readRequired('RAZORPAY_KEY_ID');
}

/** Razorpay API key secret. Server-only - never prefix with NEXT_PUBLIC_. */
export function getRazorpayKeySecret(): string {
  return readRequired('RAZORPAY_KEY_SECRET');
}

/** Number of days after delivery during which a customer may request a return. */
export function getReturnWindowDays(): number {
  const days = Number(readRequired('RETURN_WINDOW_DAYS'));
  if (!Number.isInteger(days) || days < 1) {
    throw new Error('Invalid RETURN_WINDOW_DAYS: expected a positive integer');
  }
  return days;
}

/** Seller GSTIN used on tax invoices. Server-only - never prefix with NEXT_PUBLIC_. */
export function getGstin(): string {
  const value = readRequired('GSTIN').trim().toUpperCase();
  if (!isValidGstin(value)) {
    throw new Error('Invalid GSTIN: expected a 15-character Indian GSTIN');
  }
  return value;
}

/** Seller GST registered state name used to classify intra-state vs inter-state supply. */
export function getGstRegisteredState(): string {
  return readRequired('GST_REGISTERED_STATE').trim();
}

/** Two-digit GST state code for the seller's registered state. */
export function getGstRegisteredStateCode(): string {
  const value = readRequired('GST_REGISTERED_STATE_CODE').trim();
  if (!/^\d{2}$/.test(value)) {
    throw new Error('Invalid GST_REGISTERED_STATE_CODE: expected a two-digit state code');
  }
  return value;
}

/** Seller registered address printed on invoices. */
export function getGstRegisteredAddress(): string {
  return process.env.GST_REGISTERED_ADDRESS?.trim() ?? '';
}

/** Seller legal name printed on invoices. */
export function getGstLegalName(): string {
  return readRequired('GST_LEGAL_NAME').trim();
}

/** Seller trade name printed on invoices. */
export function getGstTradeName(): string {
  return readRequired('GST_TRADE_NAME').trim();
}

/** Seller business constitution printed on invoices. */
export function getGstConstitution(): string {
  return process.env.GST_CONSTITUTION?.trim() || 'Proprietorship';
}

export interface GstSellerConfig {
  legalName: string;
  tradeName: string;
  constitution: string;
  gstin: string;
  registeredAddress: string;
  registeredState: string;
  registeredStateCode: string;
}

export function getGstSellerConfig(): GstSellerConfig {
  return {
    legalName: getGstLegalName(),
    tradeName: getGstTradeName(),
    constitution: getGstConstitution(),
    gstin: getGstin(),
    registeredAddress: getGstRegisteredAddress(),
    registeredState: getGstRegisteredState(),
    registeredStateCode: getGstRegisteredStateCode(),
  };
}

/** True during the Next.js production build phase. */
export function isBuildPhase(): boolean {
  return process.env.NEXT_PHASE === 'phase-production-build';
}
