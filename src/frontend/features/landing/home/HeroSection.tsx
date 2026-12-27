'use client';

import Link from 'next/link';
import { useAnalytics } from '@/lib/analytics/useAnalytics';
import { LAUNCHED } from '../bags';
import styles from '../landing.module.css';

export default function HeroSection() {
  const { trackCtaClick } = useAnalytics();

  return (
    <section className="relative md:h-[810px]">
      <div className="relative h-[520px] overflow-hidden md:absolute md:inset-0 md:h-full">
        <img
          src="/images/hero-street.jpg"
          alt="A woman in a long cream coat walking along a sunlit, tree-lined street"
          className={`${styles.heroPhoto} h-full w-full object-cover object-[78%_50%] md:object-[70%_60%]`}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-neutral/60 via-neutral/30 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-tr from-neutral/50 via-transparent to-transparent"
        />
      </div>
      <div className="flex flex-col items-start gap-9 px-5 pt-9 md:absolute md:inset-x-0 md:bottom-0 md:px-14 md:pb-16 md:pt-0 md:text-base-100">
        <h1 className="font-serif text-5xl leading-none tracking-tight text-balance md:whitespace-nowrap md:text-[clamp(3.25rem,6.2vw,6.75rem)] md:leading-[0.98]">
          Our first bags
          <br />
          {LAUNCHED ? 'are here' : 'are on their way'}
        </h1>
        <Link
          href={LAUNCHED ? '#bags' : '#waitlist'}
          onClick={() =>
            trackCtaClick({
              cta_text: LAUNCHED ? 'See the bags' : 'Join the waitlist',
              cta_target: LAUNCHED ? '#bags' : '#waitlist',
              location: 'landing_hero',
            })
          }
          className="border-b border-current pb-1 text-lg"
        >
          {LAUNCHED ? 'See the bags' : 'Join the waitlist'}
        </Link>
      </div>
    </section>
  );
}
