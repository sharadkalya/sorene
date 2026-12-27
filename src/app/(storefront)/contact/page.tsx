import type { Metadata } from 'next';
import { SUPPORT_EMAIL } from '@/common/site';
import BrandName from '@/frontend/components/BrandName';
import ContentPage, {
  ContentSection,
} from '@/frontend/features/storefront/ContentPage';

export const metadata: Metadata = {
  title: 'Contact Us - SORvÈNE',
  description:
    'Contact SORvÈNE for questions about products, orders, payments, delivery or returns.',
};

/** Storefront: contact information. */
export default function ContactPage() {
  return (
    <ContentPage
      title="Contact Us"
      intro={
        <div className="space-y-3">
          <p>Have a question about a product, an order, payment, delivery or returns?</p>
          <p>We&apos;re here to help.</p>
          <p>
            Please use the contact details and communication options already configured and
            published on the <BrandName /> website.
          </p>
        </div>
      }
    >
      <ContentSection heading="Contact details">
        <ul className="list-disc pl-6 space-y-2">
          <li>
            Email:{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-primary hover:underline">
              {SUPPORT_EMAIL}
            </a>
          </li>
          <li>
            Instagram:{' '}
            <a
              href="https://www.instagram.com/sorvenestudio"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              @sorvenestudio
            </a>
          </li>
          <li>
            Pinterest:{' '}
            <a
              href="https://pin.it/XHAUaCqAA"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              <BrandName /> on Pinterest
            </a>
          </li>
          <li>Location: Maharashtra, India</li>
        </ul>
      </ContentSection>
    </ContentPage>
  );
}
