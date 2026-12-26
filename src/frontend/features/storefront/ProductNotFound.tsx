import Button from '@/frontend/components/Button';

/** Storefront product 404 with a direct link back to the full catalog. */
export default function ProductNotFound() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-24 flex flex-col items-center gap-6 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-base-content/50">404</p>
      <h1 className="text-3xl md:text-4xl font-semibold leading-snug">
        Oops! You&apos;ve wandered into another universe. Let&apos;s bring you back.
      </h1>
      <Button href="/shop" variant="primary">
        Shop All
      </Button>
    </div>
  );
}
