'use client';

import { useEffect, useState } from 'react';
import Button from '@/frontend/components/Button';
import Checkbox from '@/frontend/components/Checkbox';
import RangeSlider from '@/frontend/components/RangeSlider';
import {
  STOREFRONT_PRICE_FILTER_MAX,
  STOREFRONT_PRICE_FILTER_MIN,
} from '@/common/storefront';

function clampPrice(value: number): number {
  return Math.min(
    STOREFRONT_PRICE_FILTER_MAX,
    Math.max(STOREFRONT_PRICE_FILTER_MIN, value),
  );
}

function formatPriceLabel(value: number): string {
  return `₹${value.toLocaleString('en-IN')}`;
}

export interface FilterFacet {
  id: string;
  name: string;
  slug: string;
}

export interface FilterDraft {
  categories: string[];
  collections: string[];
  minPrice: string;
  maxPrice: string;
}

interface FilterModalProps {
  categories: FilterFacet[];
  collections: FilterFacet[];
  categoryCounts: Record<string, number>;
  collectionCounts: Record<string, number>;
  selectedCategorySlugs: string[];
  selectedCollectionSlugs: string[];
  minPrice: number | undefined;
  maxPrice: number | undefined;
  lockedCategorySlug?: string;
  lockedCollectionSlug?: string;
  onApply: (filters: FilterDraft) => void;
  onClose: () => void;
}

interface FacetSelectorProps {
  title: string;
  items: FilterFacet[];
  counts: Record<string, number>;
  selected: string[];
  color: 'primary' | 'secondary';
  onToggle: (slug: string) => void;
}

function toggleSlug(list: string[], slug: string): string[] {
  return list.includes(slug) ? list.filter((entry) => entry !== slug) : [...list, slug];
}

function FacetSelector({ title, items, counts, selected, color, onToggle }: FacetSelectorProps) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-semibold">{title}</h3>
      <div className="flex max-h-56 flex-col gap-1 overflow-y-auto rounded-box bg-base-200 p-3">
        {items.map((item) => (
          <Checkbox
            key={item.id}
            color={color}
            size="sm"
            wrapperClassName="py-1"
            label={item.name}
            trailing={
              <span className="text-xs text-base-content/50 ml-auto">
                {counts[item.id] ?? 0}
              </span>
            }
            checked={selected.includes(item.slug)}
            onChange={() => onToggle(item.slug)}
          />
        ))}
      </div>
    </section>
  );
}

/** Storefront filter modal: categories, collections and price range. */
export default function FilterModal({
  categories,
  collections,
  categoryCounts,
  collectionCounts,
  selectedCategorySlugs,
  selectedCollectionSlugs,
  minPrice,
  maxPrice,
  lockedCategorySlug,
  lockedCollectionSlug,
  onApply,
  onClose,
}: FilterModalProps) {
  const [selectedCategories, setSelectedCategories] = useState(selectedCategorySlugs);
  const [selectedCollections, setSelectedCollections] = useState(selectedCollectionSlugs);
  const initialMinPrice = clampPrice(minPrice ?? STOREFRONT_PRICE_FILTER_MIN);
  const initialMaxPrice = Math.max(
    initialMinPrice,
    clampPrice(maxPrice ?? STOREFRONT_PRICE_FILTER_MAX),
  );
  const [minPriceValue, setMinPriceValue] = useState(initialMinPrice);
  const [maxPriceValue, setMaxPriceValue] = useState(initialMaxPrice);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const hasPriceDraft =
    minPriceValue > STOREFRONT_PRICE_FILTER_MIN ||
    maxPriceValue < STOREFRONT_PRICE_FILTER_MAX;

  const hasDraft =
    selectedCategories.length > 0 || selectedCollections.length > 0 || hasPriceDraft;

  const resetDraft = () => {
    setSelectedCategories([]);
    setSelectedCollections([]);
    setMinPriceValue(STOREFRONT_PRICE_FILTER_MIN);
    setMaxPriceValue(STOREFRONT_PRICE_FILTER_MAX);
  };

  const apply = () => {
    onApply({
      categories: selectedCategories,
      collections: selectedCollections,
      minPrice: String(minPriceValue),
      maxPrice: String(maxPriceValue),
    });
  };

  return (
    <div className="modal modal-open">
      <div
        className="modal-box max-w-lg p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="storefront-filter-title"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="storefront-filter-title" className="text-lg font-bold">Filters</h2>
          <Button onClick={onClose} variant="ghost" size="sm" shape="circle" aria-label="Close filters">
            ✕
          </Button>
        </div>

        <div className="flex flex-col gap-5">
          {!lockedCategorySlug && categories.length > 0 && (
            <FacetSelector
              title="Category"
              items={categories}
              counts={categoryCounts}
              selected={selectedCategories}
              color="primary"
              onToggle={(slug) => setSelectedCategories((prev) => toggleSlug(prev, slug))}
            />
          )}

          {!lockedCollectionSlug && collections.length > 0 && (
            <FacetSelector
              title="Collection"
              items={collections}
              counts={collectionCounts}
              selected={selectedCollections}
              color="secondary"
              onToggle={(slug) => setSelectedCollections((prev) => toggleSlug(prev, slug))}
            />
          )}

          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold">Price</h3>
              <span className="text-sm text-base-content/70">
                {formatPriceLabel(minPriceValue)} – {formatPriceLabel(maxPriceValue)}
              </span>
            </div>
            <RangeSlider
              min={STOREFRONT_PRICE_FILTER_MIN}
              max={STOREFRONT_PRICE_FILTER_MAX}
              step={1}
              value={[minPriceValue, maxPriceValue]}
              onChange={([min, max]) => {
                setMinPriceValue(min);
                setMaxPriceValue(max);
              }}
              minLabel="Minimum price"
              maxLabel="Maximum price"
              color="primary"
              size="sm"
              formatValue={formatPriceLabel}
            />
          </section>
        </div>

        <div className="modal-action gap-2">
          {hasDraft && (
            <Button onClick={resetDraft} variant="ghost" size="sm" className="mr-auto text-error">
              Reset
            </Button>
          )}
          <Button onClick={onClose} variant="outline">
            Cancel
          </Button>
          <Button onClick={apply} variant="primary">
            Apply filters
          </Button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose} aria-hidden="true" />
    </div>
  );
}
