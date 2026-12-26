'use client';

import { useEffect, useState } from 'react';
import Button from '@/frontend/components/Button';
import Checkbox from '@/frontend/components/Checkbox';
import TextInput from '@/frontend/components/TextInput';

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
  const [minPriceDraft, setMinPriceDraft] = useState(minPrice !== undefined ? String(minPrice) : '');
  const [maxPriceDraft, setMaxPriceDraft] = useState(maxPrice !== undefined ? String(maxPrice) : '');

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const hasDraft =
    selectedCategories.length > 0 ||
    selectedCollections.length > 0 ||
    minPriceDraft.trim() !== '' ||
    maxPriceDraft.trim() !== '';

  const resetDraft = () => {
    setSelectedCategories([]);
    setSelectedCollections([]);
    setMinPriceDraft('');
    setMaxPriceDraft('');
  };

  const apply = () => {
    onApply({
      categories: selectedCategories,
      collections: selectedCollections,
      minPrice: minPriceDraft.trim(),
      maxPrice: maxPriceDraft.trim(),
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
            <h3 className="font-semibold">Price</h3>
            <div className="flex gap-3">
              <TextInput
                size="sm"
                type="number"
                min="0"
                step="1"
                value={minPriceDraft}
                onChange={(event) => setMinPriceDraft(event.target.value)}
                placeholder="Min"
                aria-label="Minimum price"
              />
              <TextInput
                size="sm"
                type="number"
                min="0"
                step="1"
                value={maxPriceDraft}
                onChange={(event) => setMaxPriceDraft(event.target.value)}
                placeholder="Max"
                aria-label="Maximum price"
              />
            </div>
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
