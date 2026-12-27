'use client';

import Button from '@/frontend/components/Button';
import { useAnalytics } from '@/lib/analytics/useAnalytics';
import BrandName from '../BrandName';
import { ABOUT_DETAILS } from './content';

export default function AboutPreviewSection() {
  const { trackEditorialStoryClick } = useAnalytics();

  return (
    <section className="mx-auto max-w-7xl px-5 pb-20 md:px-14 md:pb-36">
      <p className="max-w-4xl font-serif text-3xl leading-tight tracking-tight text-balance md:text-5xl">
        <BrandName /> is a contemporary handbag label with a quiet point of view.
      </p>
      <div className="mt-11 grid gap-8 md:mt-16 md:grid-cols-3 md:gap-10">
        {ABOUT_DETAILS.map(([title, text]) => (
          <div key={title}>
            <h3 className="mb-2 font-serif text-3xl leading-tight">{title}</h3>
            <p className="max-w-xs text-balance">{text}</p>
          </div>
        ))}
      </div>
      <Button
        href="/about"
        onClick={() =>
          trackEditorialStoryClick({
            link_text: 'Read our story',
            link_target: '/about',
            location: 'landing_about_preview',
          })
        }
        variant="outline"
        className="btn-primary mt-16 h-14 rounded-none px-10"
      >
        Read our story
      </Button>
    </section>
  );
}
