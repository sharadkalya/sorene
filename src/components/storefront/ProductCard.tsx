import Link from "next/link";
import type { ReactNode } from "react";
import type { Product, StorefrontSettings } from "@/types/storefront";
import { canBuy, priceLine, productHref } from "@/lib/storefront/product";
import { CardPhoto } from "./CardPhoto";
import { CardHeart } from "./HeartButton";

type Props = {
  product: Product;
  settings: StorefrontSettings;
  children?: ReactNode;
  showWishlist?: boolean;
  eager?: boolean;
};

/** The one bag card. Shop, wishlist and related bags all use it. */
export function ProductCard({ product: p, settings, children, showWishlist = false, eager = false }: Props) {
  const sizes = "(min-width: 1080px) 18vw, (min-width: 641px) 24vw, 36vw";
  return (
    <div className="sv-card sv-fade">
      <Link href={productHref(p)} className="block">
        <CardPhoto product={p} sizes={sizes} eager={eager} />
        <span className="block pt-1.5 text-balance">{p.name}</span>
        {p.color?.name && <span className="sv-muted block">{p.color.name}</span>}
        <span className={canBuy(p) ? "block" : "sv-muted block"}>{priceLine(p, settings)}</span>
      </Link>
      {showWishlist && <CardHeart product={p} />}
      {children}
    </div>
  );
}
