"use client";

import Link from "next/link";
import { useState } from "react";
import type { Product, StorefrontSettings } from "@/types/storefront";
import { useAnalytics } from "@/lib/analytics/useAnalytics";
import { pouchFor, productHref } from "@/lib/storefront/product";
import { Photo } from "./Photo";

/** What the other person opens. They touch the pouch and the bag appears. */
export function HintPage({ product: p, from, settings }: { product: Product; from: string; settings: StorefrontSettings }) {
  const [open, setOpen] = useState(false);
  const { trackBagHintReveal } = useAnalytics();
  const pouch = pouchFor(p, settings);
  const reveal = () => {
    if (!open) {
      trackBagHintReveal({
        bag_type: p.categories?.[0]?.name || p.name,
        bag_colour: p.color?.name || "",
        bag_cord: p.color?.hex || "",
      });
    }
    setOpen(!open);
  };
  return (
    <main className="sv min-h-[680px] px-5 pt-8 pb-24 text-center md:pt-10">
      <h1 className="sv-serif text-4xl leading-tight text-balance md:text-5xl">A hint from {from || "someone you love"}</h1>
      <button type="button" aria-label="Open the pouch" aria-pressed={open} onClick={reveal} className="relative mx-auto mt-8 block aspect-[464/540] w-[min(330px,78vw)] overflow-hidden">
        <Photo src={p.images[0]} assets={p.imageAssets} eager sizes="330px" alt="" className="absolute inset-0 size-full object-contain p-4" />
        {pouch && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={pouch} alt="" className="absolute inset-0 size-full bg-base-100 object-contain transition duration-1000 ease-in-out" style={open ? { transform: "translateY(104%)", opacity: 0.9 } : undefined} />
        )}
      </button>
      <div className="mt-6 min-h-[150px]">
        {open ? (
          <div className="sv-rise">
            <p role="status" className="sv-serif text-3xl leading-tight">{p.name}</p>
            {p.color?.name && <p className="sv-small sv-muted mt-1">{p.color.name}</p>}
            <Link href={productHref(p)} className="sv-go mt-5 !inline-flex !px-11">See the bag</Link>
          </div>
        ) : (
          <p role="status" className="sv-small">Touch to unwrap.</p>
        )}
      </div>
    </main>
  );
}
