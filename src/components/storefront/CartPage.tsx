"use client";

import Link from "next/link";
import type { Product, StorefrontSettings } from "@/types/storefront";
import { useAnalytics, useTrackPageView } from "@/lib/analytics/useAnalytics";
import { canBuy, money, productHref } from "@/lib/storefront/product";
import { Photo } from "./Photo";
import { useCart } from "./useBag";

/** Name, colour and price come from the product, not from what was saved in the browser. */
export function CartPage({ products, settings }: { products: Product[]; settings: StorefrontSettings }) {
  const cart = useCart();
  const rows = cart.items.map((item) => ({ item, p: products.find((x) => x.slug === item.slug) }));
  const ok = rows.filter((r) => r.p && canBuy(r.p));
  const total = ok.reduce((n, r) => n + r.p!.price * r.item.quantity, 0);
  const blocked = rows.length > ok.length;
  const { trackAddToCart, trackBeginCheckout, trackRemoveFromCart } = useAnalytics();
  const analyticsItems = ok.map(({ item, p }) => ({
    item_id: item.slug,
    item_name: p?.name || item.name,
    price: p?.price ?? item.price,
    quantity: item.quantity,
  }));
  useTrackPageView(
    "view_cart",
    { value: total, currency: "INR", items: analyticsItems },
    { enabled: cart.ready && ok.length > 0, once: true },
  );

  return (
    <main className="sv min-h-[600px] px-5 pt-8 pb-20 text-center md:pt-14 md:pb-[120px]">
      <h1 className="sv-serif text-4xl leading-tight md:text-5xl">{settings.cart.title}</h1>
      <p role="status" className="sv-small sv-muted mt-2">{!cart.ready ? "\u00a0" : rows.length ? settings.cart.note : settings.cart.empty}</p>
      {rows.length > 0 && (
        <div className="sv-small mx-auto mt-9 max-w-[560px] text-left">
          {rows.map(({ item, p }) => {
            const name = p?.name || item.name;
            const buyable = !!p && canBuy(p);
            return (
              <div key={item.slug} className="sv-line-t grid grid-cols-[92px_minmax(0,1fr)_auto] items-start gap-4 py-[18px] sm:grid-cols-[112px_minmax(0,1fr)_auto] sm:gap-[22px]">
                <Link href={productHref(item)}><Photo src={p?.images[0] || item.image} assets={p?.imageAssets} sizes="112px" alt="" className="h-[106px] w-full object-contain sm:h-32" /></Link>
                <div className="pt-3">
                  <p>{name}</p>
                  {p?.color?.name && <p className="sv-muted">{p.color.name}</p>}
                  {buyable ? (
                    <div className="mt-2.5 -ml-3.5 flex items-center gap-0.5">
                      <button
                        type="button"
                        aria-label={`One less ${name}`}
                        onClick={() => {
                          cart.setQuantity(item.slug, item.quantity - 1);
                          trackRemoveFromCart({ item_id: item.slug, item_name: name, price: p?.price ?? item.price, quantity: 1, currency: "INR" });
                        }}
                        className="size-11 text-lg"
                      >
                        −
                      </button>
                      <span className="min-w-[18px] text-center">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`One more ${name}`}
                        onClick={() => {
                          cart.setQuantity(item.slug, item.quantity + 1);
                          trackAddToCart({ item_id: item.slug, item_name: name, price: p?.price ?? item.price, quantity: 1, currency: "INR" });
                        }}
                        className="size-11 text-lg"
                      >
                        +
                      </button>
                    </div>
                  ) : (
                    <p className="mt-2">
                      Not available right now.{" "}
                      <button
                        type="button"
                        className="sv-under h-11"
                        onClick={() => {
                          cart.setQuantity(item.slug, 0);
                          trackRemoveFromCart({ item_id: item.slug, item_name: name, price: p?.price ?? item.price, quantity: item.quantity, currency: "INR" });
                        }}
                      >
                        Remove
                      </button>
                    </p>
                  )}
                </div>
                <p className="pt-3">{buyable ? money(p.price * item.quantity) : ""}</p>
              </div>
            );
          })}
          <div className="sv-line-t flex justify-between pt-5 text-base font-medium"><span>Total</span><span>{money(total)}</span></div>
          <p className="sv-muted mt-0.5">{settings.labels.taxNote}</p>
          {blocked ? (
            <p role="status" className="mt-[26px] text-center">Remove the bag that is not available to continue.</p>
          ) : (
            <Link
              href={settings.links.checkout}
              onClick={() => trackBeginCheckout({ value: total, currency: "INR", items: analyticsItems })}
              className="sv-go mt-[26px]"
            >
              Checkout
            </Link>
          )}
          <p className="mt-2.5 text-center"><Link href="/shop" className="sv-under inline-block leading-[44px]">Keep looking</Link></p>
        </div>
      )}
      {cart.ready && !rows.length && <Link href="/shop" className="sv-go mt-8 !inline-flex !px-11">See the bags</Link>}
    </main>
  );
}
