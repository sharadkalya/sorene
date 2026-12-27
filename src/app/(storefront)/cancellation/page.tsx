import type { Metadata } from 'next';
import BrandName from '@/frontend/components/BrandName';
import ContentPage, {
  ContentSection,
} from '@/frontend/features/storefront/ContentPage';

export const metadata: Metadata = {
  title: 'Cancellation Policy - SORvÈNE',
  description:
    'How to request an order cancellation with SORvÈNE, what happens after dispatch and how approved cancellations are refunded.',
};

/** Storefront: order cancellation policy. */
export default function CancellationPage() {
  return (
    <ContentPage title="Cancellation Policy">
      <ContentSection heading="1. Requesting an Order Cancellation">
        <p>If you wish to cancel an order, contact <BrandName /> as soon as possible.</p>
        <p>Cancellation requests can be considered before the order is dispatched.</p>
      </ContentSection>

      <ContentSection heading="2. Orders Already Dispatched">
        <p>Once an order has been dispatched, cancellation cannot be guaranteed.</p>
        <p>Please contact <BrandName /> for assistance.</p>
      </ContentSection>

      <ContentSection heading="3. Refunds for Cancelled Orders">
        <p>
          If a cancellation is approved after payment has been made, the applicable refund will be
          processed to the original payment method wherever possible.
        </p>
        <p>
          Approved refunds are targeted to be processed within 5–7 business days after approval.
        </p>
        <p>
          The time taken for the amount to appear in your account may depend on your payment
          provider.
        </p>
      </ContentSection>
    </ContentPage>
  );
}
