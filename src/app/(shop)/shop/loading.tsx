/** Instant shell while the shop catalog loads. */
export default function ShopLoading() {
  return (
    <main className="sv" aria-busy="true" aria-label="Loading bags">
      <div className="h-[158px] md:h-[172px]" aria-hidden="true" />
      <header className="px-5 pt-3.5 text-center md:pt-1.5" aria-hidden="true">
        <div className="sv-skeleton mx-auto h-10 w-48 animate-pulse rounded md:h-12 md:w-64" />
      </header>
      <div className="sv-small mt-2.5 flex h-11 items-center justify-between px-5 md:mt-[22px]" aria-hidden="true">
        <span className="sv-skeleton h-4 w-16 animate-pulse rounded" />
        <span className="sv-skeleton h-4 w-12 animate-pulse rounded" />
      </div>
      <section aria-hidden="true" className="sv-grid">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="sv-card">
            <div className="sv-skeleton aspect-[7/8] w-full animate-pulse border border-base-300" />
            <div className="sv-skeleton mt-2 h-4 w-3/4 animate-pulse rounded" />
            <div className="sv-skeleton mt-1.5 h-3 w-1/3 animate-pulse rounded" />
          </div>
        ))}
      </section>
      <span className="sr-only">Loading bags</span>
    </main>
  );
}
