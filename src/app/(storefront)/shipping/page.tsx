import type { Metadata } from 'next';
import BrandName from '@/frontend/components/BrandName';
import ContentPage, {
  ContentSection,
} from '@/frontend/features/storefront/ContentPage';

export const metadata: Metadata = {
  title: 'Shipping Policy - SORvÈNE',
  description:
    'Information about SORvÈNE delivery locations, delivery charges, delivery timelines, order processing and tracking.',
};

/** Storefront: shipping policy. */
export default function ShippingPage() {
  return (
    <ContentPage
      title="Shipping Policy"
      intro={
        <p>
          Thank you for shopping with <BrandName />. We aim to make your shopping and delivery
          experience straightforward.
        </p>
      }
    >
      <ContentSection heading="1. Delivery Locations">
        <p>
          Delivery availability depends on the serviceability of your location. Available delivery
          locations will be confirmed during checkout.
        </p>
      </ContentSection>

      <ContentSection heading="2. Delivery Charges">
        <p>
          Shipping charges are included in the displayed product prices. No additional shipping
          charges are added during checkout.
        </p>
      </ContentSection>

      <ContentSection heading="3. Delivery Timelines">
        <p>
          Delivery timelines may vary depending on your location and shipping arrangements.
        </p>
        <p>
          Please refer to the delivery information displayed during checkout.
        </p>
        <p>
          We do not publish a fixed delivery guarantee unless one is explicitly confirmed for your
          order.
        </p>
      </ContentSection>

      <ContentSection heading="4. Order Processing">
        <p>Orders are processed after successful payment confirmation.</p>
        <p>
          Processing and dispatch updates will be communicated through the channels
          supported by{' '}
          <BrandName />.
        </p>
      </ContentSection>

      <ContentSection heading="5. Order Tracking">
        <p>
          Where tracking is available, tracking details will be shared through the relevant order
          communication.
        </p>
      </ContentSection>

      <ContentSection heading="6. Damaged Deliveries">
        <p>
          If your order arrives damaged, please contact <BrandName /> with your order details and
          photographs of the package and product.
        </p>
        <p>Our team will review the issue and assist you.</p>
      </ContentSection>
    </ContentPage>
  );
}
