import type { Product } from "@/types/storefront";
import { activeTaxa, canBuy } from "./product";

export type Filters = { collections: string[]; types: string[]; color: string; q: string; sort: SortKey };
export type SortKey = "featured" | "newest" | "lowest" | "highest";

export const SORTS: { key: SortKey; label: string }[] = [
  { key: "featured", label: "Featured" },
  { key: "newest", label: "Newest" },
  { key: "lowest", label: "Lowest price" },
  { key: "highest", label: "Highest price" },
];

export const colorKey = (p: Product) => (p.color?.name || "").trim().toLowerCase();

const has = (p: Product, key: "collections" | "categories", picked: string[]) =>
  !picked.length || activeTaxa(p[key]).some((t) => picked.includes(t.slug));

export function matches(p: Product, f: Filters, skip?: "collections" | "types") {
  const query = f.q.trim().toLowerCase();
  return (
    (!query || `${p.name} ${p.description || ""}`.toLowerCase().includes(query)) &&
    (!f.color || colorKey(p) === f.color) &&
    (skip === "collections" || has(p, "collections", f.collections)) &&
    (skip === "types" || has(p, "categories", f.types))
  );
}

/** A bag with no price yet always goes last when sorting by price. */
export function sortProducts(list: Product[], sort: SortKey) {
  const out = [...list];
  const time = (p: Product) => Date.parse(p.createdAt || "") || 0;
  const buyable = (p: Product) => (canBuy(p) ? 0 : 1);
  if (sort === "newest") return out.sort((a, b) => time(b) - time(a));
  if (sort === "lowest") return out.sort((a, b) => buyable(a) - buyable(b) || a.price - b.price);
  if (sort === "highest") return out.sort((a, b) => buyable(a) - buyable(b) || b.price - a.price);
  return out.sort((a, b) => buyable(a) - buyable(b) || Number(!!b.featured) - Number(!!a.featured));
}

type Query = Record<string, string | string[] | undefined>;
const list = (v: string | string[] | undefined) => (Array.isArray(v) ? v : (v || "").split(",")).map((x) => x.trim()).filter(Boolean);

export function filtersFromQuery(q: Query): Filters {
  const sort = list(q.sort)[0] as SortKey;
  const rawQuery = Array.isArray(q.q) ? q.q[0] : q.q;
  return {
    collections: list(q.collection),
    types: list(q.type),
    color: (list(q.color)[0] || "").toLowerCase(),
    q: (rawQuery || "").trim(),
    sort: SORTS.some((s) => s.key === sort) ? sort : "featured",
  };
}

export function queryFromFilters(f: Filters) {
  const q = new URLSearchParams();
  if (f.collections.length) q.set("collection", f.collections.join(","));
  if (f.types.length) q.set("type", f.types.join(","));
  if (f.color) q.set("color", f.color);
  if (f.q.trim()) q.set("q", f.q.trim());
  if (f.sort !== "featured") q.set("sort", f.sort);
  const s = q.toString();
  return s ? `?${s}` : "";
}
