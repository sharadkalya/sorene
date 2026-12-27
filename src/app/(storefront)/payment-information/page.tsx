import type { Metadata } from 'next';
import BrandName from '@/frontend/components/BrandName';
import ContentPage from '@/frontend/features/storefront/ContentPage';

export const metadata: Metadata = {
  title: 'Payment Information - SORvÈNE',
  description:
    'Accepted online payment methods at SORvÈNE: credit cards, debit cards and UPI. Cash on Delivery is not available.',
};

/** Storefront: payment information. */
export default function PaymentInformationPage() {
  return (
    <ContentPage title="Payment Information">
      <div className="space-y-4">
        <p>
          <BrandName /> currently accepts the following online payment methods:
        </p>
        <ul className="list-disc pl-6 space-y-2">
          <li>Credit Cards (CC)</li>
          <li>Debit Cards (DC)</li>
          <li>UPI</li>
        </ul>
        <p>All available payment options are displayed during checkout.</p>
        <p>Cash on Delivery (COD) is currently not available.</p>
        <p>Orders must be paid for online using one of the accepted payment methods.</p>
        <p>
          Payment processing is handled through the payment options made available during checkout.
        </p>
      </div>
    </ContentPage>
  );
}
