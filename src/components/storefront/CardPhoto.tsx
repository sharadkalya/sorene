"use client";

import { useEffect, useRef, useState } from "react";
import { useLinkStatus } from "next/link";
import type { Product } from "@/types/storefront";
import { hoverImageOf } from "@/lib/storefront/product";
import { Photo } from "./Photo";

type Props = { product: Product; sizes: string; eager?: boolean };

/** Loads the hover image after the page settles, or immediately on hover. */
export function CardPhoto({ product: p, sizes, eager }: Props) {
  const second = hoverImageOf(p);
  const [loadSecond, setLoadSecond] = useState(false);
  const { pending } = useLinkStatus();
  const photoRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!second || loadSecond) return;
    const el = photoRef.current;
    if (!el || !window.matchMedia("(hover: hover)").matches) return;

    let idleId: number | undefined;
    let timeoutId: number | undefined;
    const schedule = () => {
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(() => setLoadSecond(true), { timeout: 2000 });
      } else {
        timeoutId = window.setTimeout(() => setLoadSecond(true), 300);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        io.disconnect();
        if (document.readyState === "complete") schedule();
        else window.addEventListener("load", schedule, { once: true });
      },
      { rootMargin: "200px" },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      window.removeEventListener("load", schedule);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [loadSecond, second]);

  return (
    <span
      ref={photoRef}
      className="sv-photo"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse" && second) setLoadSecond(true);
      }}
    >
      {p.images[0] && (
        <Photo
          src={p.images[0]}
          assets={p.imageAssets}
          sizes={sizes}
          alt=""
          eager={eager}
          fetchPriority={eager ? "high" : undefined}
        />
      )}
      {second && loadSecond && (
        <Photo src={second} assets={p.imageAssets} sizes={sizes} alt="" className="sv-second" />
      )}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 ${
          pending ? "opacity-100" : ""
        }`}
      >
        <span className="loading loading-spinner loading-md" />
      </span>
    </span>
  );
}
