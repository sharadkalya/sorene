'use client';

import Link from 'next/link';
import { useAnalytics } from '@/lib/analytics/useAnalytics';
import BrandName from '@/frontend/components/BrandName';

const FOOTER_LINKS = [
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
  { href: '/faq', label: 'FAQs' },
  { href: '/shipping', label: 'Shipping Policy' },
  { href: '/returns', label: 'Returns and Refunds Policy' },
  { href: '/cancellation', label: 'Cancellation Policy' },
  { href: '/payment-information', label: 'Payment Information' },
  { href: '/terms', label: 'Terms and Conditions' },
  { href: '/privacy', label: 'Privacy Policy' },
];

/** Storefront footer with links to customer information and policy pages. */
export default function StoreFooter() {
  const { trackFooterLinkClick, trackOutboundSocialClick } = useAnalytics();

  return (
    <footer className="border-t border-base-300 mt-16">
      <div className="max-w-7xl mx-auto px-4 py-10 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-3">
          <Link href="/" className="text-lg leading-none">
            <BrandName />
          </Link>
          <div className="flex gap-4 text-sm text-base-content/70">
            <a
              href="https://www.instagram.com/sorvenestudio"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackOutboundSocialClick({
                  platform: 'instagram',
                  link_url: 'https://www.instagram.com/sorvenestudio',
                  location: 'storefront_footer',
                })
              }
              className="hover:text-primary"
            >
              Instagram
            </a>
            <a
              href="https://pin.it/XHAUaCqAA"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackOutboundSocialClick({
                  platform: 'pinterest',
                  link_url: 'https://pin.it/XHAUaCqAA',
                  location: 'storefront_footer',
                })
              }
              className="hover:text-primary"
            >
              Pinterest
            </a>
          </div>
        </div>

        <nav aria-label="Customer information" className="flex flex-col gap-3">
          <h2 className="text-xs font-medium uppercase tracking-widest text-base-content/60">
            Customer Information
          </h2>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-base-content/70">
            {FOOTER_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() =>
                    trackFooterLinkClick({
                      link_text: link.label,
                      link_href: link.href,
                      location: 'storefront_footer',
                    })
                  }
                  className="hover:text-primary"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="text-xs text-base-content/50">2026</div>
      </div>
    </footer>
  );
}
