import BrandName from '../BrandName';

export default function AboutHero() {
  return (
    <>
      <p className="mb-7">
        About <BrandName className="text-[1.22em]" />
      </p>
      <h1 className="mx-auto max-w-6xl font-serif text-5xl leading-none tracking-tight text-balance md:text-[clamp(3rem,6.6vw,7rem)]">
        An expression of everyday elegance.
      </h1>
    </>
  );
}
