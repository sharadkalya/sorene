'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/frontend/components/Button';
import Badge from '@/frontend/components/Badge';
import Select from '@/frontend/components/Select';
import FilterModal, { type FilterDraft } from './FilterModal';
import ProductCard, { type StorefrontProduct } from './ProductCard';
import { INCLUSIVE_PRICE_NOTE } from '@/common/pricing';
import { useTrackPageView } from '@/lib/analytics/useAnalytics';
import { formatPrice } from './format';

interface FacetItem {
  id: string;
  name: string;
  slug: string;
}

export interface CatalogData {
  products: StorefrontProduct[];
  categories: FacetItem[];
  collections: FacetItem[];
  categoryCounts: Record<string, number>;
  collectionCounts: Record<string, number>;
}

interface ProductListingProps {
  catalog: CatalogData;
  basePath: string;
  title: string;
  subtitle?: string;
  selectedCategorySlugs: string[];
  selectedCollectionSlugs: string[];
  q: string;
  sort: string;
  minPrice: number | undefined;
  maxPrice: number | undefined;
  lockedCategorySlug?: string;
  lockedCollectionSlug?: string;
}

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'discount', label: 'Discount' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'New Arrival' },
] as const;

const FILTER_PILL_CLASS =
  'h-auto gap-2 whitespace-nowrap rounded-full border border-base-300 bg-transparent px-3 py-1 font-normal text-base-content';

function FilterPill({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <Badge
      as="button"
      onClick={onRemove}
      variant="outline"
      className={FILTER_PILL_CLASS}
      aria-label={`Remove ${label} filter`}
    >
      <span>{label}</span>
      <span aria-hidden="true" className="text-base-content/50">
        ✕
      </span>
    </Badge>
  );
}

/**
 * Faceted product listing. Filters and sort live in the URL (server-driven);
 * this component renders the controls and pushes new URLs on change.
 */
export default function ProductListing(props: ProductListingProps) {
  const {
    catalog,
    basePath,
    title,
    subtitle,
    selectedCategorySlugs,
    selectedCollectionSlugs,
    q,
    sort,
    minPrice,
    maxPrice,
    lockedCategorySlug,
    lockedCollectionSlug,
  } = props;

  const router = useRouter();
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  useTrackPageView('view_item_list', {
    list_id: basePath,
    list_name: title,
    items: catalog.products.map((product, index) => ({
      item_id: product.slug,
      item_name: product.name,
      price: product.price,
      quantity: 1,
      category: product.categories?.[0]?.name,
      variant: product.color?.name,
      index,
    })),
  });

  const push = (updates: {
    categories?: string[];
    collections?: string[];
    q?: string;
    sort?: string;
    minPrice?: string;
    maxPrice?: string;
  }) => {
    const query = new URLSearchParams();

    const categories = lockedCategorySlug ? [] : (updates.categories ?? selectedCategorySlugs);
    const collections = lockedCollectionSlug ? [] : (updates.collections ?? selectedCollectionSlugs);

    if (categories.length) query.set('category', categories.join(','));
    if (collections.length) query.set('collection', collections.join(','));

    const nextQ = updates.q !== undefined ? updates.q : q;
    if (nextQ) query.set('q', nextQ);

    const nextSort = updates.sort ?? sort;
    if (nextSort && nextSort !== 'relevance') query.set('sort', nextSort);

    const nextMin = updates.minPrice !== undefined ? updates.minPrice : (minPrice !== undefined ? String(minPrice) : '');
    const nextMax = updates.maxPrice !== undefined ? updates.maxPrice : (maxPrice !== undefined ? String(maxPrice) : '');
    if (nextMin) query.set('minPrice', nextMin);
    if (nextMax) query.set('maxPrice', nextMax);

    const qs = query.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  };

  const toggleCategory = (slug: string) => {
    const next = selectedCategorySlugs.includes(slug)
      ? selectedCategorySlugs.filter((entry) => entry !== slug)
      : [...selectedCategorySlugs, slug];
    push({ categories: next });
  };

  const toggleCollection = (slug: string) => {
    const next = selectedCollectionSlugs.includes(slug)
      ? selectedCollectionSlugs.filter((entry) => entry !== slug)
      : [...selectedCollectionSlugs, slug];
    push({ collections: next });
  };

  const modalFilterCount =
    selectedCategorySlugs.length +
    selectedCollectionSlugs.length +
    (minPrice !== undefined || maxPrice !== undefined ? 1 : 0);

  const activeFilterCount =
    modalFilterCount +
    (q ? 1 : 0) +
    (lockedCategorySlug || lockedCollectionSlug ? 1 : 0);

  const applyFilters = (draft: FilterDraft) => {
    push({
      categories: draft.categories,
      collections: draft.collections,
      minPrice: draft.minPrice,
      maxPrice: draft.maxPrice,
    });
    setFilterModalOpen(false);
  };

  const clearAllFilters = () => {
    router.push(basePath);
    setFilterModalOpen(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold">{title}</h1>
        {subtitle && <p className="text-base-content/70 mt-1">{subtitle}</p>}
        <p className="text-sm text-base-content/60 mt-2">{INCLUSIVE_PRICE_NOTE}</p>
      </div>

      {/* Locked facet chips */}
      {(lockedCategorySlug || lockedCollectionSlug) && (
        <div className="flex flex-wrap gap-2 mb-4">
          {lockedCollectionSlug && (
            <Badge as="a" href="/shop" variant="outline" className="gap-1">
              {lockedCollectionSlug} ✕
            </Badge>
          )}
          {lockedCategorySlug && (
            <Badge as="a" href="/shop" variant="outline" className="gap-1">
              {lockedCategorySlug} ✕
            </Badge>
          )}
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Button onClick={() => setFilterModalOpen(true)} variant="outline" className="gap-2">
          Filters
          {modalFilterCount > 0 && (
            <Badge variant="primary" size="sm">
              {modalFilterCount}
            </Badge>
          )}
        </Button>

        <div className="flex items-center gap-2">
          <label htmlFor="product-sort" className="text-sm text-base-content/60">
            Sort by
          </label>
          <Select
            id="product-sort"
            value={sort}
            onChange={(event) => push({ sort: event.target.value })}
            className="w-44 sm:w-52"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {activeFilterCount > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {selectedCategorySlugs.map((slug) => {
            const category = catalog.categories.find((entry) => entry.slug === slug);
            return (
              <FilterPill
                key={`category-${slug}`}
                label={category?.name ?? slug}
                onRemove={() => toggleCategory(slug)}
              />
            );
          })}
          {selectedCollectionSlugs.map((slug) => {
            const collection = catalog.collections.find((entry) => entry.slug === slug);
            return (
              <FilterPill
                key={`collection-${slug}`}
                label={collection?.name ?? slug}
                onRemove={() => toggleCollection(slug)}
              />
            );
          })}
          {q && <FilterPill label={`“${q}”`} onRemove={() => push({ q: '' })} />}
          {(minPrice !== undefined || maxPrice !== undefined) && (
            <FilterPill
              label={`${minPrice !== undefined ? formatPrice(minPrice) : 'Any'} – ${
                maxPrice !== undefined ? formatPrice(maxPrice) : 'Any'
              }`}
              onRemove={() => push({ minPrice: '', maxPrice: '' })}
            />
          )}
          <Button onClick={clearAllFilters} variant="ghost" size="xs" className="text-error">
            Clear all filters
          </Button>
        </div>
      )}

      {catalog.products.length === 0 ? (
        activeFilterCount > 0 ? (
          <div className="card bg-base-100 border border-base-300">
            <div className="card-body items-center text-center py-16 gap-3">
              <p className="text-base-content/60">No products match your filters.</p>
              <Button onClick={clearAllFilters} variant="outline" size="sm">
                Clear filters
              </Button>
            </div>
          </div>
        ) : (
          <div className="card bg-base-100 border border-base-300">
            <div className="card-body items-center text-center py-16 gap-3">
              <p className="font-medium">The new collection is arriving soon.</p>
              <p className="text-base-content/60">We&apos;re curating our first drop - check back shortly.</p>
              <Button href="/" variant="primary" size="sm" className="mt-2">
                Back to home
              </Button>
            </div>
          </div>
        )
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {catalog.products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {filterModalOpen && (
        <FilterModal
          categories={catalog.categories}
          collections={catalog.collections}
          categoryCounts={catalog.categoryCounts}
          collectionCounts={catalog.collectionCounts}
          selectedCategorySlugs={selectedCategorySlugs}
          selectedCollectionSlugs={selectedCollectionSlugs}
          minPrice={minPrice}
          maxPrice={maxPrice}
          lockedCategorySlug={lockedCategorySlug}
          lockedCollectionSlug={lockedCollectionSlug}
          onApply={applyFilters}
          onClose={() => setFilterModalOpen(false)}
        />
      )}
    </div>
  );
}
