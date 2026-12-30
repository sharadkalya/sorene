"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { ImageAsset, Product } from "@/types/storefront";
import { addWishlistItem, removeWishlistItem } from "@/frontend/features/wishlist/api";
import { useStorefrontAuth } from "@/frontend/features/wishlist/StorefrontAuthContext";

/**
 * The only file that touches the store. It uses the cart and wishlist slices the
 * site already has, by their action names, so no reducer has to change.
 */
export type CartItem = { slug: string; name: string; price: number; image: string; quantity: number; gstRatePercent?: number | null };
export type WishItem = { slug: string; name: string; price: number; compareAtPrice: number | null; image: string; imageAsset: ImageAsset | null };
type State = { cart: { items: CartItem[] }; wishlist: { items: WishItem[] } };

const none = () => () => {};
/** False on the server and on the first paint, so saved items never cause a mismatch. */
const useReady = () => useSyncExternalStore(none, () => true, () => false);

const NO_CART: CartItem[] = [];
const NO_WISH: WishItem[] = [];
const NO_SLUGS: string[] = [];

export function useCart() {
  const dispatch = useDispatch();
  const ready = useReady();
  const saved = useSelector((s: State) => s.cart.items);
  const items = ready ? saved : NO_CART;
  return {
    ready,
    items,
    count: items.reduce((n, i) => n + i.quantity, 0),
    has: (slug: string) => items.some((i) => i.slug === slug),
    add: (p: Product) =>
      dispatch({ type: "cart/addItem", payload: { slug: p.slug, name: p.name, price: p.price, image: p.images[0] || "", gstRatePercent: p.gstRatePercent ?? null, quantity: 1 } }),
    setQuantity: (slug: string, quantity: number) =>
      dispatch(quantity < 1 ? { type: "cart/removeItem", payload: slug } : { type: "cart/setQuantity", payload: { slug, quantity } }),
  };
}

export function useWishlist() {
  const dispatch = useDispatch();
  const router = useRouter();
  const auth = useStorefrontAuth();
  const ready = useReady();
  const saved = useSelector((s: State) => s.wishlist.items);
  const [signedInState, setSignedInState] = useState<Record<string, boolean>>({});
  const items = ready ? saved : NO_WISH;
  const serverSlugs = auth.wishlistSlugs ?? NO_SLUGS;
  const slugs = useMemo(() => {
    if (auth.isAuthenticated) {
      const next = serverSlugs.filter((slug) => signedInState[slug] !== false);
      for (const [slug, on] of Object.entries(signedInState)) {
        if (on && !next.includes(slug)) next.push(slug);
      }
      return next;
    }
    return items.map((item) => item.slug);
  }, [auth.isAuthenticated, items, serverSlugs, signedInState]);
  const slugSet = useMemo(() => new Set(slugs), [slugs]);

  return {
    ready: auth.isAuthenticated ? true : ready,
    items,
    slugs,
    count: slugs.length,
    has: (slug: string) => slugSet.has(slug),
    toggle: async (p: Product) => {
      if (!auth.isAuthenticated) {
        dispatch({
          type: "wishlist/toggleItem",
          payload: {
            slug: p.slug,
            name: p.name,
            price: p.price,
            compareAtPrice: p.compareAtPrice ?? null,
            image: p.images[0] || "",
            imageAsset: p.imageAssets?.find((a) => a.originalUrl === p.images[0]) || p.imageAssets?.[0] || null,
          },
        });
        return;
      }

      const next = !slugSet.has(p.slug);
      setSignedInState((prev) => ({ ...prev, [p.slug]: next }));
      try {
        if (next) await addWishlistItem(p.slug);
        else await removeWishlistItem(p.slug);
        router.refresh();
      } catch {
        setSignedInState((prev) => ({ ...prev, [p.slug]: !next }));
      }
    },
  };
}
