"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";
import type { Product, StorefrontSettings } from "@/types/storefront";
import { useAnalytics } from "@/lib/analytics/useAnalytics";
import { activeTaxa, canBuy, money, pouchFor, priceLine, productHref, returnsLine, statusOf, taxonName } from "@/lib/storefront/product";
import { DaylightSection } from "./DaylightSection";
import { HintSheet, HintTag } from "./DropHint";
import { Gallery } from "./Gallery";
import { PouchIcon, ReturnIcon, VanIcon } from "./icons";
import { photoSource } from "./Photo";
import { ProductCard } from "./ProductCard";
import { ProductDetails } from "./ProductDetails";
import { useCart } from "./useBag";
import { WishlistButton } from "./HeartButton";
import { WrapMoment } from "./WrapMoment";

type Props = {
  product: Product;
  /** The same bag in every colour, including this one. */
  colours: Product[];
  related: Product[];
  favourites: Product[];
  settings: StorefrontSettings;
};

function CardRow({ title, list, settings }: { title: string; list: Product[]; settings: StorefrontSettings }) {
  if (!list.length) return null;
  return (
    <section className="pt-16 md:pt-[88px]">
      <h2 className="sv-serif mx-5 mb-[18px] text-center text-3xl leading-tight md:mb-7 md:text-[40px]">{title}</h2>
      <div className="sv-row">{list.map((p) => <ProductCard key={p.id} product={p} settings={settings} />)}</div>
    </section>
  );
}

export function ProductPage({ product: p, colours, related, favourites, settings }: Props) {
  const router = useRouter();
  const cart = useCart();
  const { trackAddToCart } = useAnalytics();
  const frame = useRef<HTMLDivElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const [wrapping, setWrapping] = useState(false);
  const [added, setAdded] = useState(false);
  const [hinting, setHinting] = useState(false);
  const [bar, setBar] = useState(false);

  const buy = canBuy(p);
  const soon = !buy && statusOf(p) !== "out_of_stock";
  const pouch = pouchFor(p, settings);
  const collection = activeTaxa(p.collections)[0];
  const returns = returnsLine(p);
  const included = (p.whatsIncluded || []).some((x) => /pouch|dust/i.test(x));
  const cord = p.color?.hex || "var(--sv-ink)";
  const { labels } = settings;
  const firstPhoto = p.images[0] ? photoSource(p.images[0], p.imageAssets) : null;
  if (firstPhoto) {
    ReactDOM.preload(firstPhoto.src, {
      as: "image",
      imageSrcSet: firstPhoto.srcSet,
      imageSizes: "(min-width: 1080px) 40vw, (min-width: 768px) 50vw, 100vw",
      fetchPriority: "high",
    });
  }

  // On phones, the buy bar comes back once the buttons have scrolled away.
  useEffect(() => {
    const el = actions.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setBar(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const trackAdd = () =>
    trackAddToCart({
      item_id: p.slug,
      item_name: p.name,
      price: p.price,
      quantity: 1,
      currency: "INR",
      category: p.categories?.[0]?.name,
      variant: p.color?.name,
    });
  const finish = () => {
    cart.add(p);
    trackAdd();
    setWrapping(false);
    setAdded(true);
  };
  const add = () => {
    if (wrapping) return;
    if (!pouch || !p.images[0] || window.matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
    else setWrapping(true);
  };
  const buyNow = () => {
    if (!cart.has(p.slug)) {
      cart.add(p);
      trackAdd();
    }
    router.push(settings.links.checkout);
  };

  const main = buy ? (
    <button type="button" className="sv-go" onClick={add}>{labels.addToCart}</button>
  ) : (
    <Link href={settings.links.waitlist} className="sv-go">{soon ? labels.joinWaitlist : labels.notifyMe}</Link>
  );

  return (
    <main className="sv">
      <nav
        aria-label="Breadcrumb"
        className="sv-small sv-muted flex flex-wrap items-center gap-2 px-5 pt-5 pb-1 md:px-8 md:pt-4 min-[1080px]:mx-auto min-[1080px]:max-w-[1328px] min-[1080px]:px-14"
      >
        <Link href="/" className="hover:underline hover:underline-offset-4">Home</Link>
        <span aria-hidden>/</span>
        <Link href="/shop" className="hover:underline hover:underline-offset-4">Shop</Link>
        <span aria-hidden>/</span>
        <span aria-current="page" className="text-base-content">{p.name}</span>
      </nav>

      <section className="flex flex-col gap-[26px] pb-16 md:grid md:grid-cols-2 md:items-start md:gap-10 md:px-8 md:pt-3 md:pb-[88px] min-[1080px]:mx-auto min-[1080px]:max-w-[1328px] min-[1080px]:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)] min-[1080px]:gap-[88px] min-[1080px]:px-14 min-[1080px]:pt-4 min-[1080px]:pb-28">
        <Gallery key={p.id} product={p} frame={frame} hidden={wrapping} />

        <div className="px-5 md:px-0 md:pt-2 min-[1080px]:pt-[22px]">
          <h1 className="sv-serif text-4xl leading-[1.2] text-balance md:text-[44px] md:leading-[1.05] min-[1080px]:text-5xl">{p.name}</h1>
          {collection && (
            <p className="sv-small mt-2.5">
              <Link href={`/shop?collection=${collection.slug}`} className="border-b border-current pb-0.5">{taxonName(collection)} collection</Link>
            </p>
          )}
          <div className="mt-[18px] flex items-center justify-between gap-3.5">
            <div>
              <p className="leading-6">
                {priceLine(p, settings)}
                {buy && !!p.compareAtPrice && p.compareAtPrice > p.price && <s className="sv-muted ml-3 text-sm">{money(p.compareAtPrice)}</s>}
              </p>
              {buy && <p className="sv-muted mt-0.5 text-sm">{labels.taxNote}</p>}
            </div>
            <WishlistButton product={p} settings={settings} />
          </div>

          {p.color?.name && (
            <div className="sv-small mt-5 flex items-center gap-2.5">
              <div role="group" aria-label="Colour" className="-ml-2 flex">
                {(colours.length ? colours : [p]).filter((c) => c.color?.hex).map((c) => (
                  <Link key={c.id} href={productHref(c)} scroll={false} aria-label={c.color!.name} aria-current={c.id === p.id || undefined} className="flex size-11 items-center justify-center">
                    <span className="size-7 rounded-full border border-black/15" style={{ background: c.color!.hex, boxShadow: `0 0 0 4px #fff, 0 0 0 5px ${c.id === p.id ? "var(--sv-ink)" : "transparent"}` }} />
                  </Link>
                ))}
              </div>
              <span>{p.color.name}</span>
            </div>
          )}
          {p.description && <p className="mt-5 max-w-[460px] whitespace-pre-line">{p.description}</p>}

          <div ref={actions} className="mt-[26px] grid gap-3">
            {main}
            {buy && <button type="button" className="sv-out" onClick={buyNow}>{labels.buyNow}</button>}
          </div>
          {settings.hint.enabled && (
            <div className="mt-[22px]">
              <HintTag title={settings.hint.title} line={settings.hint.line} cord={cord} onClick={() => setHinting(true)} />
            </div>
          )}
          <p role="status" className="sv-small text-center">{added && <Link href="/cart" className="sv-under mt-3 inline-block leading-[44px]">Wrapped. See your cart</Link>}</p>

          {(p.deliveryInfo || returns || included) && (
            <ul className="sv-small mt-[26px] grid gap-2.5">
              {p.deliveryInfo && <li className="flex items-center gap-3"><VanIcon /><span className="line-clamp-2 flex-1">{p.deliveryInfo.replace(/\.$/, "")}</span></li>}
              {returns && <li className="flex items-center gap-3"><ReturnIcon />{returns}</li>}
              {included && <li className="flex items-center gap-3"><PouchIcon />Comes in its own pouch</li>}
            </ul>
          )}
          <ProductDetails product={p} pouch={pouch} />
        </div>
      </section>

      {settings.daylight.enabled && p.cutoutImage && <DaylightSection image={p.cutoutImage} name={p.name} words={settings.daylight.words} />}
      <CardRow title={labels.related} list={related} settings={settings} />
      <CardRow title={labels.favourites} list={favourites} settings={settings} />
      <div className="h-[72px] md:h-24" />

      <div
        className="sv-line-t fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 bg-base-100 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] transition-transform duration-500 md:hidden"
        style={{ transform: bar ? "none" : "translateY(110%)", visibility: bar ? "visible" : "hidden" }}
      >
        <div className="min-w-0 flex-1 text-sm leading-[1.35]">
          <span className="block truncate">{p.name}</span>
          <span className="sv-muted block">{priceLine(p, settings)}</span>
        </div>
        <div className="flex-none">{main}</div>
      </div>

      {wrapping && <WrapMoment bag={p.images[0]} pouch={pouch} frame={frame} onDone={finish} />}
      {hinting && <HintSheet bagName={p.name} slug={p.slug} cord={cord} settings={settings} onClose={() => setHinting(false)} />}
    </main>
  );
}
