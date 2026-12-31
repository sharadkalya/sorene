"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import type { Product, StorefrontSettings, Taxon } from "@/types/storefront";
import { useTrackPageView } from "@/lib/analytics/useAnalytics";
import { colorKey, filtersFromQuery, matches, queryFromFilters, sortProducts, type Filters } from "@/lib/storefront/filters";
import { activeTaxa, taxonName } from "@/lib/storefront/product";
import { CordFilter } from "./CordFilter";
import { FilterPanel } from "./FilterPanel";
import { CloseIcon } from "./icons";
import { ProductCard } from "./ProductCard";

type Props = { products: Product[]; settings: StorefrontSettings };

/** Collections, types and colours are read from the bags, so an empty one never shows up as a choice. */
const taxaOf = (products: Product[], key: "collections" | "categories") => {
  const seen = new Map<string, Taxon>();
  products.forEach((p) => activeTaxa(p[key]).forEach((t) => seen.set(t.slug, t)));
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
};

export function ShopPage({ products, settings }: Props) {
  // The address holds the filters, so a filtered page can be shared, refreshed or opened from the menu.
  const query = useSearchParams();
  const filters = useMemo(() => filtersFromQuery(Object.fromEntries(query)), [query]);
  const [open, setOpen] = useState(false);

  const collections = useMemo(() => taxaOf(products, "collections"), [products]);
  const types = useMemo(() => taxaOf(products, "categories"), [products]);
  const cords = useMemo(() => {
    const seen = new Map<string, { key: string; name: string; hex: string }>();
    products.forEach((p) => p.color?.hex && !seen.has(colorKey(p)) && seen.set(colorKey(p), { key: colorKey(p), name: p.color.name, hex: p.color.hex }));
    return [...seen.values()];
  }, [products]);
  const list = useMemo(() => sortProducts(products.filter((p) => matches(p, filters)), filters.sort), [products, filters]);

  useTrackPageView("view_item_list", {
    list_id: "/shop",
    list_name: settings.shop.title,
    items: list.map((product, index) => ({
      item_id: product.slug,
      item_name: product.name,
      price: product.price,
      quantity: 1,
      category: product.categories?.[0]?.name,
      variant: product.color?.name,
      index,
    })),
  });

  const change = (next: Partial<Filters>) => window.history.replaceState(null, "", window.location.pathname + queryFromFilters({ ...filters, ...next }));
  const clearAll = () => change({ collections: [], types: [], color: "", q: "" });

  const name = (all: Taxon[], slug: string) => {
    const t = all.find((x) => x.slug === slug);
    return t ? taxonName(t) : slug;
  };
  const color = cords.find((c) => c.key === filters.color);
  const picked = [
    ...(filters.q ? [{ id: "q", name: `Search: ${filters.q}`, off: () => change({ q: "" }) }] : []),
    ...(color ? [{ id: "color", name: color.name, off: () => change({ color: "" }) }] : []),
    ...filters.collections.map((s) => ({ id: s, name: name(collections, s), off: () => change({ collections: filters.collections.filter((x) => x !== s) }) })),
    ...filters.types.map((s) => ({ id: s, name: name(types, s), off: () => change({ types: filters.types.filter((x) => x !== s) }) })),
  ];
  const active = filters.collections.length + filters.types.length + (filters.q ? 1 : 0);
  const feature = settings.shop.feature;
  const showFeature = feature.enabled && !!feature.imageUrl && !picked.length && list.length > 3;
  const featured = products.find((p) => p.slug === feature.productSlug);

  return (
    <main className="sv">
      {settings.shop.showCords && cords.length > 1 && (
        <CordFilter cords={cords} picked={filters.color} onPick={(key) => change({ color: filters.color === key ? "" : key })} />
      )}
      <header className="px-5 pt-3.5 text-center md:pt-1.5">
        <h1 className="sv-serif text-4xl leading-tight md:text-5xl md:leading-[1.1]">{picked.length === 1 && picked[0].id !== "q" ? picked[0].name : settings.shop.title}</h1>
        {settings.shop.showCords && cords.length > 1 && <p className="sv-small sv-muted mt-2">{filters.color ? settings.shop.noteActive : settings.shop.note}</p>}
      </header>

      <div className="sv-small mt-2.5 flex h-11 items-center justify-between px-5 md:mt-[22px]">
        <span role="status" className="sv-muted">{`${list.length} ${list.length === 1 ? "bag" : "bags"}`}</span>
        <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="h-11 hover:underline hover:underline-offset-[6px]">
          {active ? `Filter (${active})` : "Filter"}
        </button>
      </div>
      {picked.length > 0 && (
        <div className="sv-small flex flex-wrap gap-x-[22px] px-5 pb-2">
          {picked.map((t) => (
            <button key={t.id} type="button" onClick={t.off} aria-label={`Remove ${t.name}`} className="flex h-11 items-center gap-[7px]">
              {t.name}
              <CloseIcon size={14} />
            </button>
          ))}
          <button type="button" onClick={clearAll} className="sv-under h-11">Clear all</button>
        </div>
      )}

      <section aria-label="Bags" className="sv-grid">
        {showFeature && (
          <Link href={featured ? `/shop/products/${featured.slug}` : "/shop"} className="sv-feature">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={feature.imageUrl} alt={feature.alt || featured?.name || ""} loading="eager" fetchPriority="high" decoding="async" />
          </Link>
        )}
        {list.map((p, index) => (
          <ProductCard key={p.id} product={p} settings={settings} eager={index === 0} />
        ))}
        {!list.length && (
          <div className="col-span-full pt-14 text-center">
            <p className="sv-serif text-3xl">Nothing like that yet.</p>
            {picked.length > 0 && <button type="button" onClick={clearAll} className="sv-small sv-under mt-2 h-11">See every bag</button>}
          </div>
        )}
      </section>

      {open && (
        <FilterPanel
          filters={filters}
          count={list.length}
          collections={collections.map((t) => ({ slug: t.slug, name: taxonName(t), empty: !products.some((p) => matches(p, { ...filters, collections: [t.slug] })) }))}
          types={types.map((t) => ({ slug: t.slug, name: taxonName(t), empty: !products.some((p) => matches(p, { ...filters, types: [t.slug] })) }))}
          onChange={change}
          onClear={() => change({ collections: [], types: [], sort: "featured", q: "" })}
          onClose={() => setOpen(false)}
        />
      )}
    </main>
  );
}
