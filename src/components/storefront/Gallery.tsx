"use client";

import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import Lightbox from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Thumbnails from "yet-another-react-lightbox/plugins/thumbnails";
import Fullscreen from "yet-another-react-lightbox/plugins/fullscreen";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/thumbnails.css";
import type { Product } from "@/types/storefront";
import { useAnalytics } from "@/lib/analytics/useAnalytics";
import { buildProductLightboxSlides } from "@/frontend/features/storefront/product-gallery";
import { PhotoArrow } from "./icons";
import { Photo } from "./Photo";

type Props = { product: Product; frame: RefObject<HTMLDivElement | null>; hidden: boolean };

interface LightboxZoomRef {
  zoom: number;
  minZoom: number;
  maxZoom: number;
  offsetX: number;
  offsetY: number;
  disabled: boolean;
  zoomIn: () => void;
  zoomOut: () => void;
  changeZoom: (targetZoom: number, rapid?: boolean, dx?: number, dy?: number) => void;
}

export function Gallery({ product: p, frame, hidden }: Props) {
  const { trackProductGalleryInteraction } = useAnalytics();
  const rail = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const zoomRef = useRef<LightboxZoomRef | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const n = p.images.length;
  const label = [p.name, p.color?.name].filter(Boolean).join(", ");
  const slides = useMemo(
    () => buildProductLightboxSlides(p.images, p.imageAssets, label),
    [p.images, p.imageAssets, label],
  );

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
  };

  const openLightbox = (index: number) => {
    setAt(index);
    setLightboxOpen(true);
    trackProductGalleryInteraction({
      item_id: p.slug,
      item_name: p.name,
      action: "open",
      image_index: index,
      image_count: n,
    });
  };

  const handleImagePointerDown = (event: ReactPointerEvent<HTMLImageElement>) => {
    if (event.isPrimary === false) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const zoom = zoomRef.current;
    if (!zoom || zoom.disabled) return;

    const delay = event.pointerType === "touch" ? 300 : 500;
    const last = lastTapRef.current;
    const isDoubleTap =
      last !== null &&
      event.timeStamp - last.time < delay &&
      Math.hypot(event.clientX - last.x, event.clientY - last.y) < 30;

    if (!isDoubleTap) {
      lastTapRef.current = { time: event.timeStamp, x: event.clientX, y: event.clientY };
      return;
    }

    lastTapRef.current = null;

    if (zoom.zoom > 1) {
      zoom.changeZoom(zoom.minZoom, false);
      return;
    }

    const targetZoom = Math.min(zoom.maxZoom, zoom.zoom * 2);
    if (targetZoom <= zoom.zoom) return;

    const container = event.currentTarget.closest<HTMLElement>(".yarl__container");
    const rect = container?.getBoundingClientRect();
    const dx = rect ? event.clientX - rect.left - rect.width / 2 : 0;
    const dy = rect ? event.clientY - rect.top - rect.height / 2 : 0;
    zoom.changeZoom(targetZoom, false, dx, dy);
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
            } else if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openLightbox(at);
            }
          }}
        >
          {p.images.map((src, i) => (
            <div
              key={src}
              className={`sv-slide ${src === p.lifestyleImage ? "sv-slide-full" : ""}`}
              onClick={() => openLightbox(i)}
            >
              <Photo src={src} assets={p.imageAssets} eager={i === 0} fetchPriority={i === 0 ? "high" : undefined} sizes="(min-width: 1080px) 40vw, (min-width: 768px) 50vw, 100vw" alt={n > 1 ? `${label}, photo ${i + 1}` : label} />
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
      <Lightbox
        open={lightboxOpen}
        close={() => setLightboxOpen(false)}
        index={at}
        slides={slides}
        plugins={[Zoom, Thumbnails, Fullscreen]}
        zoom={{ ref: zoomRef, maxZoomPixelRatio: 1, doubleClickDelay: 0, doubleTapDelay: 0 }}
        carousel={{ imageProps: { onPointerDown: handleImagePointerDown } }}
      />
    </div>
  );
}
