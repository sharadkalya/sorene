'use client';

import Link from 'next/link';
import { useAnalytics } from '@/lib/analytics/useAnalytics';
import BrandName from '../BrandName';
import { LAUNCHED } from '../bags';

export default function AboutClosing() {
  const { trackCtaClick } = useAnalytics();

  return (
    <section className="pb-28 pt-32 md:pb-44 md:pt-52">
      <p className="font-serif text-4xl leading-tight tracking-tight md:text-[clamp(2.875rem,5.4vw,5.75rem)] md:leading-none">
        <span className="block text-balance">Not made for a moment.</span>{' '}
        <span className="block text-balance">Made to be part of many.</span>
      </p>
      <p className="mt-10 text-base text-balance md:text-[17px]">
        <BrandName className="text-[1.22em]" /> - Carry your own kind of elegance.
      </p>
      <Link
        href={LAUNCHED ? '/#bags' : '/#waitlist'}
        onClick={() =>
          trackCtaClick({
            cta_text: LAUNCHED ? 'See the bags' : 'Join the waitlist',
            cta_target: LAUNCHED ? '/#bags' : '/#waitlist',
            location: 'about_closing',
          })
        }
        className="mt-12 inline-block border-b border-current pb-1 text-base md:text-[17px]"
      >
        {LAUNCHED ? 'See the bags' : 'Join the waitlist'}
      </Link>
    </section>
  );
}
