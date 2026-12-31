/** Instant shell while the product page loads. */
export default function ProductLoading() {
  return (
    <main className="sv" aria-busy="true" aria-label="Loading product">
      <div
        aria-hidden="true"
        className="sv-small sv-muted flex flex-wrap items-center gap-2 px-5 pt-5 pb-1 md:px-8 md:pt-4 min-[1080px]:mx-auto min-[1080px]:max-w-[1328px] min-[1080px]:px-14"
      >
        <div className="sv-skeleton h-4 w-32 animate-pulse rounded" />
      </div>
      <section
        aria-hidden="true"
        className="flex flex-col gap-[26px] pb-16 md:grid md:grid-cols-2 md:items-start md:gap-10 md:px-8 md:pt-3 md:pb-[88px] min-[1080px]:mx-auto min-[1080px]:max-w-[1328px] min-[1080px]:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)] min-[1080px]:gap-[88px] min-[1080px]:px-14 min-[1080px]:pt-4 min-[1080px]:pb-28"
      >
        <div className="min-[1080px]:grid min-[1080px]:grid-cols-[72px_minmax(0,1fr)] min-[1080px]:gap-6">
          <div className="hidden content-start gap-2.5 min-[1080px]:grid">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="sv-skeleton aspect-[4/5] w-[72px] animate-pulse" />
            ))}
          </div>
          <div className="sv-skeleton aspect-[7/8] w-full animate-pulse border border-base-300" />
        </div>
        <div className="px-5 md:px-0 md:pt-2 min-[1080px]:pt-[22px]">
          <div className="sv-skeleton h-10 w-4/5 animate-pulse rounded md:h-12" />
          <div className="sv-skeleton mt-3 h-4 w-24 animate-pulse rounded" />
          <div className="sv-skeleton mt-5 h-5 w-28 animate-pulse rounded" />
          <div className="sv-skeleton mt-6 h-20 w-full max-w-[460px] animate-pulse rounded" />
          <div className="mt-[26px] grid gap-3">
            <div className="sv-skeleton h-[52px] w-full animate-pulse" />
            <div className="sv-skeleton h-[52px] w-full animate-pulse" />
          </div>
        </div>
      </section>
      <span className="sr-only">Loading product</span>
    </main>
  );
}
