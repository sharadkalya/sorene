import Link from "next/link";
import type { ReactNode } from "react";
import type { Product, StorefrontSettings } from "@/types/storefront";
import { canBuy, hoverImageOf, priceLine, productHref } from "@/lib/storefront/product";
import { CardHeart } from "./HeartButton";
import { Photo } from "./Photo";

type Props = { product: Product; settings: StorefrontSettings; children?: ReactNode; showWishlist?: boolean };

/** The one bag card. Shop, wishlist and related bags all use it. */
export function ProductCard({ product: p, settings, children, showWishlist = false }: Props) {
  const second = hoverImageOf(p);
  const sizes = "(min-width: 1080px) 18vw, (min-width: 641px) 24vw, 36vw";
  return (
    <div className="sv-card sv-fade">
      <Link href={productHref(p)} className="block">
        <span className="sv-photo">
          {p.images[0] && <Photo src={p.images[0]} assets={p.imageAssets} sizes={sizes} alt="" className={second ? "sv-swap" : undefined} />}
          {second && <Photo src={second} assets={p.imageAssets} sizes={sizes} alt="" className="sv-second" />}
        </span>
        <span className="block pt-1.5 text-balance">{p.name}</span>
        {p.color?.name && <span className="sv-muted block">{p.color.name}</span>}
        <span className={canBuy(p) ? "block" : "sv-muted block"}>{priceLine(p, settings)}</span>
      </Link>
      {showWishlist && <CardHeart product={p} />}
      {children}
    </div>
  );
}
