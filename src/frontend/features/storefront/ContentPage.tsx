import type { ReactNode } from 'react';

interface ContentSectionProps {
  heading: string;
  children: ReactNode;
}

/** Section wrapper for informational and policy pages. */
export function ContentSection({ heading, children }: ContentSectionProps) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold text-base-content">{heading}</h2>
      {children}
    </section>
  );
}

interface ContentPageProps {
  title: string;
  intro?: ReactNode;
  lastUpdated?: string;
  children: ReactNode;
}

/** Shared layout for storefront information and policy pages. */
export default function ContentPage({ title, intro, lastUpdated, children }: ContentPageProps) {
  return (
    <article className="max-w-3xl mx-auto px-4 py-12">
      <header className="mb-10 space-y-4">
        <h1 className="text-3xl font-semibold tracking-wide">{title}</h1>
        {intro && <div className="text-base-content/70 leading-relaxed space-y-3">{intro}</div>}
        {lastUpdated && <p className="text-sm text-base-content/60">Last updated: {lastUpdated}</p>}
      </header>
      <div className="space-y-8 text-base-content/80 leading-relaxed">{children}</div>
    </article>
  );
}
