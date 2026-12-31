"use client";

import { useRef, useState, type RefObject } from "react";
import type { Product } from "@/types/storefront";
import { useAnalytics } from "@/lib/analytics/useAnalytics";
import { PhotoArrow } from "./icons";
import { Photo } from "./Photo";

type Props = { product: Product; frame: RefObject<HTMLDivElement | null>; hidden: boolean };

export function Gallery({ product: p, frame, hidden }: Props) {
  const { trackProductGalleryInteraction } = useAnalytics();
  const rail = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [zoom, setZoom] = useState({ i: -1, origin: "50% 50%" });
  const n = p.images.length;
  const label = [p.name, p.color?.name].filter(Boolean).join(", ");

  const go = (i: number) => {
    const el = rail.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el?.scrollTo({ left: i * el.clientWidth, behavior: calm ? "auto" : "smooth" });
    if (i !== at) {
      trackProductGalleryInteraction({
        item_id: p.slug,
        item_name: p.name,
        action: "change",
        image_index: i,
        image_count: n,
      });
    }
    setAt(i);
    setZoom({ i: -1, origin: "50% 50%" });
  };

  return (
    <div className="relative md:sticky md:top-24 min-[1080px]:top-[108px] min-[1080px]:grid min-[1080px]:grid-cols-[72px_minmax(0,1fr)] min-[1080px]:gap-6">
      <div className="hidden content-start gap-2.5 min-[1080px]:grid" role="group" aria-label="Photos">
        {n > 1 &&
          p.images.map((src, i) => (
            <button key={src} type="button" aria-label={`Photo ${i + 1}`} aria-pressed={i === at} onClick={() => go(i)} className="block aspect-[4/5] w-[72px] border-b" style={{ borderColor: i === at ? "var(--sv-ink)" : "transparent" }}>
              <Photo src={src} assets={p.imageAssets} sizes="72px" alt="" className={`size-full ${src === p.lifestyleImage ? "object-cover" : "object-contain"}`} />
            </button>
          ))}
      </div>
      <div ref={frame} className="relative min-w-0">
        <div
          ref={rail}
          tabIndex={0}
          role="group"
          aria-label={`Photos of ${label}`}
          className="sv-rail"
          style={hidden ? { opacity: 0, transition: "none" } : undefined}
          onScroll={(e) => {
            const i = Math.round(e.currentTarget.scrollLeft / (e.currentTarget.clientWidth || 1));
            if (i !== at) setAt(i);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
              e.preventDefault();
              go((at + (e.key === "ArrowRight" ? 1 : n - 1)) % n);
            }
          }}
        >
          {p.images.map((src, i) => (
            <div
              key={src}
              className={`sv-slide ${src === p.lifestyleImage ? "sv-slide-full" : ""} ${zoom.i === i ? "sv-slide-zoom" : ""}`}
              onClick={(e) => {
                const b = e.currentTarget.getBoundingClientRect();
                const origin = `${(((e.clientX - b.left) / b.width) * 100).toFixed(0)}% ${(((e.clientY - b.top) / b.height) * 100).toFixed(0)}%`;
                const zoomedIn = zoom.i === i;
                if (!zoomedIn) {
                  trackProductGalleryInteraction({
                    item_id: p.slug,
                    item_name: p.name,
                    action: "open",
                    image_index: i,
                    image_count: n,
                  });
                }
                setZoom(zoomedIn ? { i: -1, origin } : { i, origin });
              }}
            >
              <Photo src={src} assets={p.imageAssets} eager={i === 0} fetchPriority={i === 0 ? "high" : undefined} sizes="(min-width: 1080px) 40vw, (min-width: 768px) 50vw, 100vw" alt={n > 1 ? `${label}, photo ${i + 1}` : label} style={{ transformOrigin: zoom.origin }} />
            </div>
          ))}
        </div>
        {n > 1 && !hidden && (
          <>
            <button type="button" aria-label="Previous photo" onClick={() => go((at + n - 1) % n)} className="sv-arrow left-0 justify-start"><PhotoArrow back /></button>
            <button type="button" aria-label="Next photo" onClick={() => go((at + 1) % n)} className="sv-arrow right-0 justify-end"><PhotoArrow /></button>
            <span className="sr-only" aria-live="polite">{`${at + 1} of ${n}`}</span>
          </>
        )}
      </div>
    </div>
  );
}
