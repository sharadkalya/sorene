'use client';

import { SUPPORT_EMAIL } from '@/common/site';
import { useAnalytics } from '@/lib/analytics/useAnalytics';
import BrandName from './BrandName';

export default function SiteFooter() {
  const { trackFooterLinkClick, trackOutboundSocialClick } = useAnalytics();

  return (
    <footer className="flex flex-col items-center justify-between gap-2 border-t border-base-content/10 px-5 pb-8 pt-6 md:mx-14 md:flex-row md:gap-8 md:px-0 md:pb-9 md:pt-7">
      <BrandName className="text-2xl" />
      <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-8">
        <a
          className="link link-hover inline-flex min-h-11 items-center"
          href="https://www.instagram.com/sorvenestudio"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            trackOutboundSocialClick({
              platform: 'instagram',
              link_url: 'https://www.instagram.com/sorvenestudio',
              location: 'landing_footer',
            })
          }
        >
          Instagram
        </a>
        <a
          className="link link-hover inline-flex min-h-11 items-center"
          href="https://pin.it/XHAUaCqAA"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            trackOutboundSocialClick({
              platform: 'pinterest',
              link_url: 'https://pin.it/XHAUaCqAA',
              location: 'landing_footer',
            })
          }
        >
          Pinterest
        </a>
        <a
          className="link link-hover inline-flex min-h-11 items-center"
          href={`mailto:${SUPPORT_EMAIL}`}
          onClick={() =>
            trackFooterLinkClick({
              link_text: SUPPORT_EMAIL,
              link_href: `mailto:${SUPPORT_EMAIL}`,
              location: 'landing_footer',
            })
          }
        >
          {SUPPORT_EMAIL}
        </a>
      </nav>
      <span>© {new Date().getFullYear()}</span>
    </footer>
  );
}
