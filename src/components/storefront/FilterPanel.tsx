"use client";

import { SORTS, type Filters, type SortKey } from "@/lib/storefront/filters";
import { CloseIcon } from "./icons";
import { Panel } from "./Panel";

export type Option = { slug: string; name: string; empty: boolean };
type Props = {
  filters: Filters;
  collections: Option[];
  types: Option[];
  count: number;
  onChange: (next: Partial<Filters>) => void;
  onClear: () => void;
  onClose: () => void;
};

const swap = (list: string[], x: string) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

export function FilterPanel({ filters, collections, types, count, onChange, onClear, onClose }: Props) {
  const group = (title: string, key: "collections" | "types", options: Option[]) =>
    options.length > 0 && (
      <fieldset className="pt-[22px]">
        <legend className="float-left mb-1.5 w-full font-serif text-xl leading-[26px] font-medium">{title}</legend>
        <div className="clear-both grid grid-cols-2 gap-x-4">
          {options.map((o) => {
            const on = filters[key].includes(o.slug);
            return (
              <label key={o.slug} className="sv-check">
                <input type="checkbox" checked={on} disabled={o.empty && !on} onChange={() => onChange({ [key]: swap(filters[key], o.slug) })} />
                <span>{o.name}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
    );

  return (
    <Panel label="Filter" side="right" onClose={onClose}>
      <div className="sv-line-b mx-5 flex h-16 flex-none items-center justify-between sm:mx-6">
        <h2 className="font-serif text-xl leading-[26px] font-medium">Filter</h2>
        <button type="button" aria-label="Close the filter" onClick={onClose} className="-mr-3 flex size-11 items-center justify-center">
          <CloseIcon size={20} />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 sm:px-6">
        {group("Collection", "collections", collections)}
        {group("Type", "types", types)}
        <fieldset className="pt-[22px]">
          <legend className="float-left mb-1.5 w-full font-serif text-xl leading-[26px] font-medium">Sort by</legend>
          <div className="clear-both grid grid-cols-2 gap-x-4">
            {SORTS.map((s) => (
              <label key={s.key} className="sv-check">
                <input type="radio" name="sort" checked={filters.sort === s.key} onChange={() => onChange({ sort: s.key as SortKey })} />
                <span>{s.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="sv-line-t grid flex-none grid-cols-2 pb-[env(safe-area-inset-bottom)]">
        <button type="button" onClick={onClear} className="h-[52px] text-sm font-medium">Clear</button>
        <button type="button" onClick={onClose} className="sv-go">{count ? `Show ${count} ${count === 1 ? "bag" : "bags"}` : "No bags match"}</button>
      </div>
    </Panel>
  );
}
