"use client";

import Link from "next/link";
import { useState } from "react";
import type { Product, StorefrontSettings } from "@/types/storefront";
import { canBuy } from "@/lib/storefront/product";
import { HintSheet, HintTag } from "./DropHint";
import { ProductCard } from "./ProductCard";
import { useCart, useWishlist } from "./useBag";

/** Saved bags are looked up again here, so the price and status are always today's. */
export function WishlistPage({ products, settings }: { products: Product[]; settings: StorefrontSettings }) {
  const wish = useWishlist();
  const cart = useCart();
  const [hinting, setHinting] = useState(false);
  const list = wish.slugs.flatMap((slug) => products.find((p) => p.slug === slug) || []);
  const n = list.length;
  const names = list.map((p) => [p.name, p.color?.name].filter(Boolean).join(", ")).join("; ");

  return (
    <main className="sv min-h-[600px] px-2 pt-8 pb-20 text-center sm:px-3 md:pt-14 md:pb-[120px]">
      <h1 className="sv-serif text-4xl leading-tight md:text-5xl">{settings.wishlist.title}</h1>
      <p role="status" className="sv-small sv-muted mt-2">{!wish.ready ? "\u00a0" : n ? `${n} ${n === 1 ? "bag" : "bags"} you have your eye on.` : settings.wishlist.empty}</p>
      {n > 0 && (
        <>
          <div className="mt-9 flex flex-wrap justify-center gap-x-2 gap-y-8 sm:gap-x-3 sm:gap-y-12">
            {list.map((p) => (
              <div key={p.id} className="w-[calc(50%-4px)] sm:w-[calc(33.333%-8px)] min-[1080px]:w-[calc(25%-9px)]">
                <ProductCard product={p} settings={settings} showWishlist>
                  {canBuy(p) ? (
                    cart.has(p.slug) ? (
                      <Link href="/cart" className="sv-under mt-1 inline-block leading-[44px]">In your cart</Link>
                    ) : (
                      <button type="button" onClick={() => cart.add(p)} className="sv-under mt-1 h-11">{settings.labels.addToCart}</button>
                    )
                  ) : (
                    <Link href={settings.links.waitlist} className="sv-under mt-1 inline-block leading-[44px]">{settings.labels.joinWaitlist}</Link>
                  )}
                </ProductCard>
              </div>
            ))}
          </div>
          {settings.hint.enabled && (
            <div className="mx-auto mt-12 max-w-[440px] px-3 sm:px-0 md:mt-16">
              <HintTag title={settings.hint.title} line={settings.hint.wishlistLine} cord="#7A1B2A" onClick={() => setHinting(true)} />
            </div>
          )}
        </>
      )}
      {wish.ready && !n && <Link href="/shop" className="sv-go mt-8 !inline-flex !px-11">See the bags</Link>}
      {hinting && (
        <HintSheet
          bagName={names}
          path="/shop"
          line={settings.hint.wishlistLine}
          extra={`${names}.`}
          cord="#7A1B2A"
          settings={settings}
          onClose={() => setHinting(false)}
        />
      )}
    </main>
  );
}
