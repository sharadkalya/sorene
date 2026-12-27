import type { Metadata } from 'next';
import BrandName from '@/frontend/components/BrandName';
import ContentPage, {
  ContentSection,
} from '@/frontend/features/storefront/ContentPage';

export const metadata: Metadata = {
  title: 'Returns and Refunds Policy - SORvÈNE',
  description:
    'Read the SORvÈNE returns and refunds policy, including the 7-day return window, return eligibility and refund timelines.',
};

/** Storefront: returns and refunds policy. */
export default function ReturnsPage() {
  return (
    <ContentPage
      title="Returns and Refunds Policy"
      intro={
        <p>
          At <BrandName />, we want you to be confident about your purchase. We offer a 7-day
          no-questions-asked return policy, subject to the conditions outlined below.
        </p>
      }
    >
      <ContentSection heading="1. Return Window">
        <p>You can request a return within 7 days from the date you receive your order.</p>
      </ContentSection>

      <ContentSection heading="2. Return Eligibility">
        <p>Our 7-day return policy applies when:</p>
        <ul className="list-disc pl-6 space-y-2">
          <li>The bag is completely unused.</li>
          <li>The product is in its original condition.</li>
          <li>The original packaging is retained.</li>
          <li>Original tags and included accessories are intact.</li>
        </ul>
        <p>
          Products showing signs of use, wear, misuse or damage caused after delivery are not
          eligible for change-of-mind returns.
        </p>
      </ContentSection>

      <ContentSection heading="3. How to Request a Return">
        <p>To initiate a return:</p>
        <ol className="list-decimal pl-6 space-y-2">
          <li>Contact <BrandName /> within 7 days of receiving your order.</li>
          <li>Share your order details and request a return.</li>
          <li>Wait for confirmation and pickup instructions from our team.</li>
          <li>Hand over the product according to the pickup instructions provided.</li>
        </ol>
        <p>
          <BrandName /> will arrange and pay for return pickup for eligible returns. <BrandName /> will
          provide pickup instructions after approving the request.
        </p>
        <p>
          Please do not send products back without receiving pickup instructions from <BrandName />.
        </p>
      </ContentSection>

      <ContentSection heading="4. Damaged, Defective or Incorrect Products">
        <p>
          If you receive a damaged, defective or incorrect product, please contact <BrandName /> with
          your order details and supporting photographs.
        </p>
        <p>
          These cases are handled separately from ordinary change-of-mind returns.
        </p>
        <p>
          Eligible claims will be reviewed and appropriate assistance will be provided in accordance
          with applicable consumer protection laws.
        </p>
      </ContentSection>

      <ContentSection heading="5. Refund Process">
        <p>
          Once the returned product is received, it will be inspected to verify that it meets the
          applicable return conditions.
        </p>
        <p>If the return is approved, the refund will be initiated.</p>
        <p>Refunds will be issued to the original payment method wherever possible.</p>
      </ContentSection>

      <ContentSection heading="6. Refund Timeline">
        <p>
          Approved refunds are targeted to be processed within 5–7 business days after approval.
        </p>
        <p>
          The actual time taken for the refund to appear in your account may depend on your bank or
          payment provider.
        </p>
      </ContentSection>

      <ContentSection heading="7. Exchanges">
        <p>For exchange requests, please contact <BrandName /> with your order details.</p>
        <p>
          Exchange requests are subject to product availability and confirmation from our team. Do
          not assume that an exchange is automatically available.
        </p>
      </ContentSection>

      <ContentSection heading="8. Important Notes">
        <ul className="list-disc pl-6 space-y-2">
          <li>Return requests must be initiated within 7 days of delivery.</li>
          <li>The bag must be unused and in its original packaging.</li>
          <li>Original tags and included accessories must be intact.</li>
          <li>Contact <BrandName /> before returning a product.</li>
          <li>
            <BrandName /> will arrange and pay for return pickup for eligible returns.
          </li>
          <li>
            This policy does not limit any rights customers have under applicable consumer protection
            laws.
          </li>
        </ul>
      </ContentSection>
    </ContentPage>
  );
}
