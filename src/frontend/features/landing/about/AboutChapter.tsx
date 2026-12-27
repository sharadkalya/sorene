import type { ReactNode } from 'react';

interface AboutChapterProps {
  title: string;
  children: ReactNode;
}

export default function AboutChapter({ title, children }: AboutChapterProps) {
  return (
    <section className="mt-24 md:mt-36">
      <h2 className="font-serif text-4xl leading-none tracking-tight text-balance md:text-5xl">
        {title}
      </h2>
      {children}
    </section>
  );
}
