'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { BRAND_NAME } from '@/common/site';
import { useAnalytics } from '@/lib/analytics/useAnalytics';
import BrandName from './BrandName';
import { LAUNCHED, SHOP_URL } from './bags';

function subscribeToScroll(onStoreChange: () => void) {
  window.addEventListener('scroll', onStoreChange, { passive: true });
  return () => window.removeEventListener('scroll', onStoreChange);
}

function getScrollSnapshot() {
  return window.scrollY > 8;
}

function getServerScrollSnapshot() {
  return false;
}

interface SiteHeaderProps {
  overlay?: boolean;
  current?: '' | 'about';
}

export default function SiteHeader({ overlay = false, current = '' }: SiteHeaderProps) {
  const { trackCtaClick, trackEditorialStoryClick } = useAnalytics();
  const location = current === 'about' ? 'about_header' : 'landing_header';
  const scrolled = useSyncExternalStore(
    subscribeToScroll,
    getScrollSnapshot,
    getServerScrollSnapshot,
  );

  const tone =
    overlay && !scrolled ? 'bg-transparent text-base-100' : 'bg-base-100 text-base-content';
  const line = scrolled ? 'border-b border-base-content/10' : 'border-b border-transparent';
  const pull = overlay ? '-mb-16 md:-mb-24' : '';
  const linkClass = 'link link-hover inline-flex min-h-11 items-center';
  const aboutClass = `${linkClass} hidden underline-offset-4 md:inline-flex ${
    current === 'about' ? 'underline' : ''
  }`;

  return (
    <header
      className={`navbar sticky top-0 z-50 h-16 min-h-0 px-4 py-0 transition-colors duration-500 md:h-24 md:px-14 ${tone} ${line} ${pull}`}
    >
      <nav aria-label="Main" className="navbar-start gap-8">
        <Link
          href="/#bags"
          onClick={() => trackCtaClick({ cta_text: 'Bags', cta_target: '/#bags', location })}
          className={linkClass}
        >
          Bags
        </Link>
        <Link
          href="/about"
          aria-current={current === 'about' ? 'page' : undefined}
          onClick={() =>
            trackEditorialStoryClick({
              link_text: 'About',
              link_target: '/about',
              location,
            })
          }
          className={aboutClass}
        >
          About
        </Link>
      </nav>
      <Link href="/" className="navbar-center leading-none" aria-label={`${BRAND_NAME}, home`}>
        <BrandName className="text-3xl md:text-5xl" />
      </Link>
      <div className="navbar-end">
        {LAUNCHED ? (
          <a
            href={SHOP_URL}
            onClick={() =>
              trackCtaClick({ cta_text: 'Shop', cta_target: SHOP_URL, location })
            }
            className={linkClass}
          >
            Shop
          </a>
        ) : (
          <Link
            href="/#waitlist"
            onClick={() =>
              trackCtaClick({ cta_text: 'Waitlist', cta_target: '/#waitlist', location })
            }
            className={linkClass}
          >
            Waitlist
          </Link>
        )}
      </div>
    </header>
  );
}
