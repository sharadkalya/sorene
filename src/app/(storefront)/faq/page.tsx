import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import BrandName from '@/frontend/components/BrandName';
import ContentPage, {
  ContentSection,
} from '@/frontend/features/storefront/ContentPage';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions - SORvÈNE',
  description:
    'Find answers to common questions about SORvÈNE products, orders, payments, shipping and returns.',
};

function FaqItem({ question, children }: { question: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="text-base font-semibold text-base-content">{question}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

/** Storefront: frequently asked questions. */
export default function FaqPage() {
  return (
    <ContentPage
      title="Frequently Asked Questions"
      intro={
        <p>
          Find answers to common questions about <BrandName /> products, orders, payments, shipping
          and returns. If you need further assistance, please contact our support team through the{' '}
          <Link href="/contact" className="text-primary hover:underline">
            contact information
          </Link>{' '}
          available on our website.
        </p>
      }
    >
      <ContentSection heading="Products">
        <div className="space-y-6">
          <FaqItem question={<>1. What is <BrandName />?</>}>
            <p>
              <BrandName /> offers bags designed to complement your everyday needs and lifestyle.
              Explore our collection to find a bag that suits your preferences and requirements.
            </p>
          </FaqItem>
          <FaqItem question="2. How do I choose the right bag?">
            <p>
              Consider how you plan to use your bag, the storage space you need and the style you
              prefer. Refer to the individual product descriptions and specifications to find the
              right option.
            </p>
          </FaqItem>
          <FaqItem question={<>3. How do I care for my <BrandName /> bag?</>}>
            <p>
              We recommend following the care instructions provided with your product, where
              available. Avoid exposing your bag to conditions or cleaning methods that could damage
              its material.
            </p>
          </FaqItem>
          <FaqItem question="4. Can the actual product colour differ from the images?">
            <p>
              Product colours may appear slightly different depending on your screen settings and
              display.
            </p>
          </FaqItem>
        </div>
      </ContentSection>

      <ContentSection heading="Orders and Payments">
        <div className="space-y-6">
          <FaqItem question="5. How can I place an order?">
            <p>
              Browse our collection, select your preferred product, add it to your cart and proceed
              to checkout. Follow the checkout instructions to complete your purchase.
            </p>
          </FaqItem>
          <FaqItem question={<>6. Which payment methods does <BrandName /> accept?</>}>
            <p>We currently accept:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Credit Cards</li>
              <li>Debit Cards</li>
              <li>UPI</li>
            </ul>
            <p>All available payment methods are displayed during checkout.</p>
          </FaqItem>
          <FaqItem question={<>7. Does <BrandName /> offer Cash on Delivery (COD)?</>}>
            <p>
              No. <BrandName /> currently does not offer Cash on Delivery. Orders must be paid for
              online using an available Credit Card, Debit Card or UPI payment option.
            </p>
          </FaqItem>
          <FaqItem question="8. Will I receive an order confirmation?">
            <p>
              Order confirmation information will be provided through the communication channels
              supported by our website after a successful purchase.
            </p>
          </FaqItem>
          <FaqItem question="9. Can I modify my order after placing it?">
            <p>
              If you need to make changes to your order, please contact <BrandName /> as soon as
              possible. Changes cannot be guaranteed once an order has been processed or dispatched.
            </p>
          </FaqItem>
        </div>
      </ContentSection>

      <ContentSection heading="Shipping and Delivery">
        <div className="space-y-6">
          <FaqItem question="10. How long does delivery take?">
            <p>
              Delivery timelines depend on the destination and shipping arrangements. Please refer
              to the delivery information displayed during checkout.
            </p>
          </FaqItem>
          <FaqItem question={<>11. Where does <BrandName /> deliver?</>}>
            <p>
              Available delivery locations are determined by the serviceability information provided
              during checkout.
            </p>
          </FaqItem>
          <FaqItem question="12. How can I track my order?">
            <p>
              If tracking is available for your order, use the tracking information shared through
              the order communication.
            </p>
          </FaqItem>
          <FaqItem question="13. What should I do if my package arrives damaged?">
            <p>
              Please contact <BrandName /> and share your order details and photographs of the
              damaged package or product. Our team will review the issue and assist you.
            </p>
          </FaqItem>
        </div>
      </ContentSection>

      <ContentSection heading="Returns and Refunds">
        <div className="space-y-6">
          <FaqItem question={<>14. What is <BrandName />&apos;s return policy?</>}>
            <p>
              <BrandName /> offers a 7-day no-questions-asked return policy from the date of
              delivery.
            </p>
            <p>
              To qualify for a return, the bag must be completely unused and returned in its original
              packaging, with its original tags and included accessories intact.
            </p>
            <p>
              <BrandName /> will arrange and pay for return pickup for eligible returns.
            </p>
          </FaqItem>
          <FaqItem question="15. Can I return a bag after using it?">
            <p>
              No. Our 7-day no-questions-asked return policy applies only to unused bags in their
              original packaging.
            </p>
            <p>
              Products showing signs of use, wear or misuse are not eligible for change-of-mind
              returns.
            </p>
            <p>
              This does not affect legitimate claims involving defective, damaged or incorrectly
              delivered products.
            </p>
          </FaqItem>
          <FaqItem question="16. Do I need to retain the original packaging?">
            <p>
              Yes. The product must be returned in its original packaging, with its original tags and
              included accessories intact.
            </p>
          </FaqItem>
          <FaqItem question="17. How do I initiate a return?">
            <p>
              Contact <BrandName /> within 7 days of delivery and request a return. Please provide
              your order details.
            </p>
            <p>
              Wait for confirmation from our team. <BrandName /> will arrange and pay for return pickup
              for eligible returns and provide pickup instructions after approving the request.
            </p>
            <p>
              Do not send the product back before receiving pickup instructions from <BrandName />.
            </p>
          </FaqItem>
          <FaqItem question="18. What happens after my return request is approved?">
            <p>
              Once the return request is approved, <BrandName /> will provide pickup instructions
              and arrange return pickup.
            </p>
            <p>
              Once the returned product is received, it will be inspected to verify that it meets
              the return conditions. Eligible refunds will be processed after approval.
            </p>
          </FaqItem>
          <FaqItem question="19. How long do refunds take?">
            <p>
              Approved refunds are targeted to be processed within 5–7 business days after approval,
              subject to the payment provider&apos;s processing time.
            </p>
            <p>Refunds will be issued to the original payment method wherever possible.</p>
          </FaqItem>
          <FaqItem question="20. What if I receive a defective, damaged or incorrect product?">
            <p>
              Please contact <BrandName /> with your order details and relevant photographs. Such
              cases are handled separately from ordinary change-of-mind returns.
            </p>
          </FaqItem>
        </div>
      </ContentSection>

      <ContentSection heading="Contact">
        <FaqItem question={<>21. How can I contact <BrandName />?</>}>
          <p>
            Please use the{' '}
            <Link href="/contact" className="text-primary hover:underline">
              contact information
            </Link>{' '}
            published on our official website to get in touch with our support team.
          </p>
        </FaqItem>
      </ContentSection>
    </ContentPage>
  );
}
