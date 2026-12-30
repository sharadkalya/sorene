"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { StorefrontSettings, Taxon } from "@/types/storefront";
import { activeTaxa, taxonName } from "@/lib/storefront/product";
import { CartIcon, CloseIcon, HeartIcon, MenuIcon } from "./icons";
import { Panel } from "./Panel";
import { useCart, useWishlist } from "./useBag";

type Props = {
  settings: StorefrontSettings;
  collections: Taxon[];
  categories: Taxon[];
  /** Put the site's own search box here. It sits at the top of the menu. */
  search?: ReactNode;
};

const icon = "relative flex size-11 items-center justify-center";
const count = "absolute top-[3px] right-0 text-[13px] leading-4";

export function SiteHeader({ settings, collections, categories, search }: Props) {
  const [open, setOpen] = useState(false);
  const cart = useCart();
  const wish = useWishlist();
  const close = () => setOpen(false);
  const big = "block font-serif text-[22px] leading-10 font-light tracking-[.01em] hover:underline hover:decoration-1 hover:underline-offset-[7px]";

  return (
    <header className="sv sticky top-0 z-40 grid h-[68px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center px-[18px] md:h-[84px] md:px-8 min-[1080px]:h-24 min-[1080px]:px-14">
      <style>{`:root{--storefront-heart:${settings.heartColor}}`}</style>
      <nav aria-label="Main" className="flex items-center gap-8">
        <button type="button" aria-label="Open the menu" aria-haspopup="dialog" onClick={() => setOpen(true)} className="-ml-[11px] flex size-11 items-center justify-center"><MenuIcon size={25} /></button>
        <Link href="/shop" className="hidden leading-[44px] min-[1080px]:block">Bags</Link>
        <Link href="/about" className="hidden leading-[44px] min-[1080px]:block">About</Link>
      </nav>
      <Link href="/" aria-label="SORvÈNE, home" className="font-serif text-[26px] leading-none font-medium tracking-[.05em] min-[360px]:text-3xl md:text-4xl min-[1080px]:text-5xl">SORvÈNE</Link>
      <div className="-mr-2.5 flex items-center gap-1.5 justify-self-end">
        <Link href="/wishlist" aria-label={`Wishlist, ${wish.count} saved`} className={icon}>
          <HeartIcon size={25} on={wish.count > 0} />
          <span aria-hidden className={count}>{wish.count || ""}</span>
        </Link>
        <Link href="/cart" data-cart-icon aria-label={`Cart, ${cart.count} ${cart.count === 1 ? "bag" : "bags"}`} className={icon}>
          <CartIcon size={25} />
          <span aria-hidden className={count}>{cart.count || ""}</span>
        </Link>
      </div>

      {open && (
        <Panel label="Menu" side="left" onClose={close}>
          <div className="overflow-y-auto px-7 pt-3 pb-9 md:px-14 md:pt-[26px] md:pb-10">
            <button type="button" aria-label="Close the menu" onClick={close} className="mb-[18px] -ml-[11px] flex size-11 items-center justify-center"><CloseIcon size={25} /></button>
            {search}
            {collections.length > 0 && (
              <>
                <p className="sv-muted mb-1.5 text-[13px] leading-5">Collections</p>
                {activeTaxa(collections).map((c) => <Link key={c.id} href={`/shop?collection=${c.slug}`} onClick={close} className={big}>{taxonName(c)}</Link>)}
              </>
            )}
            <p className="sv-muted mt-7 mb-1.5 text-[13px] leading-5">Bags</p>
            <Link href="/shop" onClick={close} className={big}>Shop all</Link>
            {activeTaxa(categories).map((c) => <Link key={c.id} href={`/shop?type=${c.slug}`} onClick={close} className={big}>{taxonName(c)}</Link>)}
            {settings.menu.links.length > 0 && (
              <div className="sv-line-t mt-7 pt-4">
                {settings.menu.links.map((l) => <Link key={l.label} href={l.href} onClick={close} className="block text-[15px] leading-10">{l.label}</Link>)}
              </div>
            )}
          </div>
        </Panel>
      )}
    </header>
  );
}
