"use client";

import type { Product, StorefrontSettings } from "@/types/storefront";
import { HeartIcon } from "./icons";
import { useWishlist } from "./useBag";

/** Small heart on a card. */
export function CardHeart({ product }: { product: Product }) {
  const { has, toggle } = useWishlist();
  const on = has(product.slug);
  const name = [product.name, product.color?.name].filter(Boolean).join(", ");
  return (
    <button type="button" className="sv-pop" aria-pressed={on} aria-label={`${on ? "Remove" : "Save"} ${name}`} onClick={() => toggle(product)}>
      <HeartIcon on={on} size={19} width={1.2} />
    </button>
  );
}

/** Labelled button on the product page. */
export function WishlistButton({ product, settings }: { product: Product; settings: StorefrontSettings }) {
  const { has, toggle } = useWishlist();
  const on = has(product.slug);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => toggle(product)}
      className="sv-pop flex h-11 flex-none items-center gap-[9px] border px-[14px] text-sm font-medium whitespace-nowrap"
      style={{ borderColor: on ? "var(--sv-heart)" : "var(--sv-ink)" }}
    >
      <HeartIcon on={on} size={21} />
      <span>{on ? settings.labels.inWishlist : settings.labels.wishlist}</span>
    </button>
  );
}
