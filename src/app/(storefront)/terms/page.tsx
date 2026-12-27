import type { Metadata } from 'next';
import Link from 'next/link';
import BrandName from '@/frontend/components/BrandName';
import ContentPage, {
  ContentSection,
} from '@/frontend/features/storefront/ContentPage';

export const metadata: Metadata = {
  title: 'Terms and Conditions - SORvÈNE',
  description: 'Terms and Conditions for using the SORvÈNE website and placing orders.',
};

/** Storefront: terms and conditions. */
export default function TermsPage() {
  return (
    <ContentPage title="Terms and Conditions">
      <ContentSection heading="1. Introduction">
        <p>Welcome to <BrandName />.</p>
        <p>
          By accessing or using our website, you agree to these Terms and Conditions. Please read
          them carefully before placing an order.
        </p>
      </ContentSection>

      <ContentSection heading="2. Products and Descriptions">
        <p>
          We make reasonable efforts to display accurate product descriptions, photographs and
          specifications.
        </p>
        <p>
          Product colours may appear slightly different depending on screen settings and display
          characteristics.
        </p>
        <p>Customers should review the product details before placing an order.</p>
      </ContentSection>

      <ContentSection heading="3. Pricing and Payments">
        <p>
          Product prices displayed on the website are final prices inclusive of applicable GST
          and shipping.
        </p>
        <p>No additional GST or shipping charges are added during checkout.</p>
        <p>
          <BrandName /> accepts Credit Cards, Debit Cards and UPI through the payment options
          provided during checkout.
        </p>
        <p>Cash on Delivery is not available.</p>
      </ContentSection>

      <ContentSection heading="4. Orders">
        <p>An order is subject to successful payment and confirmation.</p>
        <p>
          <BrandName /> reserves the right to review an order where necessary, subject to applicable
          law.
        </p>
      </ContentSection>

      <ContentSection heading="5. Shipping and Delivery">
        <p>
          Delivery availability and timelines are communicated through the checkout process or
          applicable order communication.
        </p>
        <p>Delivery timelines may vary by destination and shipping arrangements.</p>
      </ContentSection>

      <ContentSection heading="6. Returns and Refunds">
        <p>
          Returns and refunds are governed by the <BrandName />{' '}
          <Link href="/returns" className="text-primary hover:underline">
            Returns and Refunds Policy
          </Link>{' '}
          published on this website.
        </p>
        <p>Customers should review that policy before placing an order.</p>
      </ContentSection>

      <ContentSection heading="7. Intellectual Property">
        <p>
          Website content, branding, photographs, designs and other materials may be protected by
          applicable intellectual property laws.
        </p>
        <p>
          They must not be copied, reproduced or used without appropriate authorisation.
        </p>
      </ContentSection>

      <ContentSection heading="8. Website Use">
        <p>
          Customers agree not to misuse the website, interfere with its operation or engage in
          unlawful activities through it.
        </p>
      </ContentSection>

      <ContentSection heading="9. Limitation of Liability">
        <p>
          Nothing in these Terms and Conditions is intended to exclude or limit rights or remedies
          that cannot lawfully be excluded or limited under applicable law.
        </p>
      </ContentSection>

      <ContentSection heading="10. Changes to These Terms">
        <p>
          <BrandName /> may update these Terms and Conditions when necessary. Updated terms will be
          published on this page.
        </p>
      </ContentSection>

      <ContentSection heading="11. Contact">
        <p>
          For questions about these Terms and Conditions, please use the{' '}
          <Link href="/contact" className="text-primary hover:underline">
            contact information
          </Link>{' '}
          published on the official <BrandName /> website.
        </p>
      </ContentSection>
    </ContentPage>
  );
}
