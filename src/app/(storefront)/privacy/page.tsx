import type { Metadata } from 'next';
import Link from 'next/link';
import { SUPPORT_EMAIL } from '@/common/site';
import BrandName from '@/frontend/components/BrandName';
import ContentPage, {
  ContentSection,
} from '@/frontend/features/storefront/ContentPage';

export const metadata: Metadata = {
  title: 'Privacy Policy - SORvÈNE',
  description: 'How SORvÈNE collects, uses, and protects your personal information.',
};

/** Public privacy policy (linked from Meta's WhatsApp configuration and the storefront). */
export default function PrivacyPage() {
  return (
    <ContentPage title="Privacy Policy" lastUpdated="27 December 2026">
      <ContentSection heading="1. Introduction">
        <p>
          <BrandName /> respects your privacy and is committed to protecting the personal
          information you share while using our website.
        </p>
        <p>
          This Privacy Policy explains how information may be collected, used and protected when you
          browse our website or place an order.
        </p>
      </ContentSection>

      <ContentSection heading="2. Information We Collect">
        <p>Depending on how you use our website, information may include:</p>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            <strong>Name and contact details</strong> - your name, phone number, and email address
            if you subscribe to updates or provide one.
          </li>
          <li>
            <strong>Delivery information</strong> - the shipping address you provide at checkout.
          </li>
          <li>
            <strong>Order and transaction-related information</strong> - the items you order, order
            status, return requests, payment reference, amount and currency.
          </li>
          <li>
            <strong>Account information</strong> - your saved delivery addresses, wishlist and order
            history.
          </li>
          <li>
            <strong>Information provided when contacting customer support</strong> - your order
            details and any photographs or messages you share.
          </li>
          <li>
            <strong>Technical information related to website usage</strong> - your IP address (used
            for security and abuse prevention), browser and device details, and cookie or browser
            storage data.
          </li>
        </ul>
        <p>
          We keep your information only for as long as necessary to provide our services and meet
          applicable legal and accounting obligations. Cart contents are stored on your device until
          you clear them.
        </p>
      </ContentSection>

      <ContentSection heading="3. How We Use Information">
        <p>Information collected may be used to:</p>
        <ul className="list-disc pl-6 space-y-2">
          <li>Process and fulfil customer orders.</li>
          <li>Verify your phone number by sending a one-time verification code.</li>
          <li>Communicate order confirmations and updates.</li>
          <li>Provide customer support.</li>
          <li>Process eligible returns, cancellations and refunds.</li>
          <li>Send updates and offers where you have subscribed or opted in.</li>
          <li>Maintain website functionality.</li>
          <li>Protect the website against fraud, abuse and misuse, including rate limiting.</li>
          <li>Meet applicable legal and regulatory obligations.</li>
        </ul>
      </ContentSection>

      <ContentSection heading="4. Payment Information">
        <p>
          Payment processing is handled through the payment options made available during checkout.
          Payments are processed by our payment provider, Razorpay. <BrandName /> does not store your
          card details or other sensitive payment information on its servers.
        </p>
      </ContentSection>

      <ContentSection heading="5. Sharing of Information">
        <p>We do not sell your personal information. We share it only as follows:</p>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            <strong>Service providers</strong> - we use service providers involved in operating the
            website, processing payments, fulfilling orders and delivering customer support, where
            required. These include WhatsApp (Meta) for one-time verification codes, Razorpay for
            payment processing, Resend for email delivery, MongoDB Atlas for database hosting, and
            Cloudflare R2 for media storage. Meta&rsquo;s handling of that data is governed by its
            own privacy policy.
          </li>
          <li>
            <strong>Legal requirements</strong> - where disclosure is required by law or to protect
            our rights and the security of our users.
          </li>
        </ul>
      </ContentSection>

      <ContentSection heading="6. Data Security">
        <p>
          <BrandName /> takes reasonable measures to protect customer information. However, no
          online system can guarantee absolute security.
        </p>
        <p>
          These measures include encryption in transit (HTTPS), hashing of one-time codes, signed
          session cookies and server-side access controls.
        </p>
      </ContentSection>

      <ContentSection heading="7. Cookies and Website Technologies">
        <p>
          We use strictly necessary cookies and browser storage: a session cookie to keep you signed
          in, and local storage to remember your cart, guest wishlist and site theme. These are
          required for the Site to function or remember your preferences and are not used for
          advertising or cross-site tracking.
        </p>
      </ContentSection>

      <ContentSection heading="8. Customer Rights">
        <p>
          Customers may contact <BrandName /> regarding their personal information and applicable
          privacy rights under relevant laws.
        </p>
        <p>Depending on where you live, you may have the right to:</p>
        <ul className="list-disc pl-6 space-y-2">
          <li>Access the personal information we hold about you.</li>
          <li>Ask us to correct or delete your information.</li>
          <li>Withdraw consent you have previously given.</li>
          <li>Object to or restrict certain processing.</li>
          <li>Receive a copy of your data in a portable format.</li>
        </ul>
        <p>
          To exercise any of these rights, please use the contact information published on the
          official <BrandName /> website.
        </p>
      </ContentSection>

      <ContentSection heading="9. Changes to This Policy">
        <p>
          <BrandName /> may update this Privacy Policy when necessary. Updated content will be
          published on this page.
        </p>
      </ContentSection>

      <ContentSection heading="10. Contact">
        <p>
          For privacy-related questions, please use the contact information published on the{' '}
          <Link href="/contact" className="text-primary hover:underline">
            official <BrandName /> website
          </Link>
          , or email us at{' '}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="text-primary hover:underline">
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </ContentSection>
    </ContentPage>
  );
}
