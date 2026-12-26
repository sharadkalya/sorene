'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type {
  AdminProductRecord,
  CategoryRecord,
  CollectionRecord,
  ProductStatus,
} from '@/backend/features/catalog/catalog.types';
import Button from '@/frontend/components/Button';
import Checkbox from '@/frontend/components/Checkbox';
import ColorInput from '@/frontend/components/ColorInput';
import Radio from '@/frontend/components/Radio';
import Select from '@/frontend/components/Select';
import Switch from '@/frontend/components/Switch';
import Textarea from '@/frontend/components/Textarea';
import TextInput from '@/frontend/components/TextInput';
import { PRODUCT_STATUS_OPTIONS } from '@/frontend/features/catalog/product-status';
import ImageUploader from './ImageUploader';
import { updateProduct, type UpdateProductInput } from './api';

const SECTIONS = [
  { id: 'basics', label: 'Basics' },
  { id: 'color', label: 'Color' },
  { id: 'pricing', label: 'Pricing & stock' },
  { id: 'description', label: 'Description' },
  { id: 'details', label: 'Materials & manufacturing' },
  { id: 'images', label: 'Images' },
  { id: 'hover-image', label: 'Hover image' },
  { id: 'organization', label: 'Categories & collections' },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

const FIRST_SECTION: SectionId = SECTIONS[0].id;
const LAST_SECTION: SectionId = SECTIONS[SECTIONS.length - 1].id;
const SECTION_OFFSET = 96;

interface ProductEditorProps {
  product: AdminProductRecord;
  categories: CategoryRecord[];
  collections: CollectionRecord[];
}

interface ProductForm {
  name: string;
  description: string;
  price: string;
  compareAtPrice: string;
  images: string[];
  hoverImage: string | null;
  categoryIds: string[];
  collectionIds: string[];
  status: ProductStatus;
  featured: boolean;
  materialInfo: string;
  manufacturingInfo: string;
  colorName: string;
  colorHex: string;
  stockQuantity: string;
}

function isNearBottom(): boolean {
  return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
}

function toggleId(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((entry) => entry !== id) : [...list, id];
}

function toFullHex(value: string): string | null {
  const match = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(value.trim());
  if (!match) return null;
  const digits = match[1].toLowerCase();
  if (digits.length === 3) {
    return `#${digits[0]}${digits[0]}${digits[1]}${digits[1]}${digits[2]}${digits[2]}`;
  }
  return `#${digits}`;
}

function buildPayload(form: ProductForm): UpdateProductInput | string {
  const name = form.name.trim();
  if (!name) return 'Product name is required.';

  if (form.price.trim() === '') return 'Price is required.';
  const price = Number(form.price);
  if (!Number.isFinite(price) || price < 0) return 'Price must be 0 or more.';

  let compareAtPrice: number | null = null;
  if (form.compareAtPrice.trim()) {
    const value = Number(form.compareAtPrice);
    if (!Number.isFinite(value) || value < 0) return 'Compare-at price must be 0 or more.';
    compareAtPrice = value;
  }

  const stockQuantity = form.stockQuantity.trim() ? Number(form.stockQuantity) : 0;
  if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
    return 'Stock quantity must be a whole number of 0 or more.';
  }

  const colorName = form.colorName.trim();
  const colorHexInput = form.colorHex.trim();
  let color: UpdateProductInput['color'] = null;
  if (colorName || colorHexInput) {
    if (!colorName) return 'Color name is required when a hex code is set.';
    if (!colorHexInput) return 'Hex code is required when a color name is set.';
    const hex = toFullHex(colorHexInput);
    if (!hex) return 'Hex code must look like #fff or #ffffff.';
    color = { name: colorName, hex };
  }

  return {
    name,
    description: form.description.trim(),
    price,
    compareAtPrice,
    images: form.images,
    hoverImage: form.hoverImage,
    categories: form.categoryIds,
    collections: form.collectionIds,
    status: form.status,
    featured: form.featured,
    materialInfo: form.materialInfo.trim(),
    manufacturingInfo: form.manufacturingInfo.trim(),
    color,
    stockQuantity,
  };
}

/**
 * Full product editor with a sticky section index. Scrolling updates the active
 * section, and clicking an index item jumps to that section.
 */
export default function ProductEditor({ product, categories, collections }: ProductEditorProps) {
  const router = useRouter();
  const [form, setForm] = useState<ProductForm>(() => ({
    name: product.name,
    description: product.description,
    price: String(product.price),
    compareAtPrice: product.compareAtPrice != null ? String(product.compareAtPrice) : '',
    images: product.images,
    hoverImage: product.hoverImage ?? null,
    categoryIds: product.categories.map((category) => category.id),
    collectionIds: product.collections.map((collection) => collection.id),
    status: product.status,
    featured: product.featured,
    materialInfo: product.materialInfo ?? '',
    manufacturingInfo: product.manufacturingInfo ?? '',
    colorName: product.color?.name ?? '',
    colorHex: product.color?.hex ?? '',
    stockQuantity: String(product.stockQuantity ?? 0),
  }));
  const [activeSection, setActiveSection] = useState<SectionId>(FIRST_SECTION);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const scrollLockRef = useRef<SectionId | null>(null);
  const lockTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    let frame = 0;

    const updateActiveSection = () => {
      const lockedId = scrollLockRef.current;
      if (lockedId) {
        const target = document.getElementById(lockedId);
        const targetTop = target?.getBoundingClientRect().top ?? 0;
        const reached =
          Math.abs(targetTop) <= SECTION_OFFSET || (lockedId === LAST_SECTION && isNearBottom());
        if (!reached) return;
        scrollLockRef.current = null;
      }

      let current: SectionId = FIRST_SECTION;
      if (isNearBottom()) {
        current = LAST_SECTION;
      } else {
        for (const section of SECTIONS) {
          const element = document.getElementById(section.id);
          if (element && element.getBoundingClientRect().top <= SECTION_OFFSET) {
            current = section.id;
          }
        }
      }
      setActiveSection(current);
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        updateActiveSection();
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      if (lockTimeoutRef.current !== null) {
        window.clearTimeout(lockTimeoutRef.current);
        lockTimeoutRef.current = null;
      }
    };
  }, []);

  const scrollToSection = (sectionId: SectionId) => {
    setActiveSection(sectionId);
    scrollLockRef.current = sectionId;
    if (lockTimeoutRef.current !== null) {
      window.clearTimeout(lockTimeoutRef.current);
    }
    lockTimeoutRef.current = window.setTimeout(() => {
      scrollLockRef.current = null;
    }, 1500);
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = buildPayload(form);
    if (typeof payload === 'string') {
      setError(payload);
      setNotice('');
      return;
    }

    setSaving(true);
    setError('');
    setNotice('');

    try {
      await updateProduct(product.id, payload);
      setNotice('Changes saved.');
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save the product. Please check your connection and try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Link href="/admin/catalog/products" className="text-sm font-medium text-primary hover:underline">
            ← Back to products
          </Link>
          <h1 className="text-3xl font-bold">{form.name.trim() || product.name}</h1>
        </div>
        <Button type="submit" form="product-form" variant="primary" disabled={saving}>
          {saving ? <span className="loading loading-spinner loading-sm"></span> : 'Save changes'}
        </Button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="alert alert-success" role="status">
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-6 items-start">
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <nav aria-label="Product sections" className="card bg-base-100 border border-base-300 p-2">
            <ul className="menu w-full gap-1 p-0">
              {SECTIONS.map((section) => {
                const active = activeSection === section.id;
                return (
                  <li key={section.id}>
                    <button
                      type="button"
                      className={active ? 'menu-active' : ''}
                      aria-current={active ? 'location' : undefined}
                      onClick={() => scrollToSection(section.id)}
                    >
                      {section.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <form id="product-form" onSubmit={handleSubmit} className="flex flex-col gap-6 min-w-0">
          <section id="basics" className="card bg-base-100 border border-base-300 scroll-mt-6">
            <div className="card-body gap-4">
              <h2 className="text-lg font-semibold">Basics</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Name</span>
                  <TextInput
                    type="text"
                    value={form.name}
                    onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                    placeholder="Product name"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Status</span>
                  <Select
                    className="w-full"
                    value={form.status}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, status: event.target.value as ProductStatus }))
                    }
                  >
                    {PRODUCT_STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                  <span className="text-xs text-base-content/50">
                    Draft and archived products stay hidden from shoppers.
                  </span>
                </div>
              </div>

              <Switch
                label="Featured product"
                description="Show this product in the featured-first sort."
                checked={form.featured}
                onChange={(checked) => setForm((prev) => ({ ...prev, featured: checked }))}
              />

              <p className="text-xs text-base-content/50">Slug: {product.slug}</p>
            </div>
          </section>

          <section id="color" className="card bg-base-100 border border-base-300 scroll-mt-6">
            <div className="card-body gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold">Color</h2>
                <p className="text-sm text-base-content/70">
                  Add a named color for this product. Leave both fields empty to remove it.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Color name</span>
                  <TextInput
                    type="text"
                    value={form.colorName}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, colorName: event.target.value }))
                    }
                    placeholder="Sun bright"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Hex code</span>
                  <div className="flex items-center gap-2">
                    <ColorInput
                      value={toFullHex(form.colorHex) ?? '#ffffff'}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, colorHex: event.target.value }))
                      }
                      aria-label="Pick color"
                    />
                    <TextInput
                      type="text"
                      value={form.colorHex}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, colorHex: event.target.value }))
                      }
                      placeholder="#fff or #ffffff"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section id="pricing" className="card bg-base-100 border border-base-300 scroll-mt-6">
            <div className="card-body gap-4">
              <h2 className="text-lg font-semibold">Pricing & stock</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Price (INR)</span>
                  <TextInput
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(event) => setForm((prev) => ({ ...prev, price: event.target.value }))}
                    placeholder="0.00"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Compare-at price (optional)</span>
                  <TextInput
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.compareAtPrice}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, compareAtPrice: event.target.value }))
                    }
                    placeholder="Original price"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Stock quantity (internal)</span>
                  <TextInput
                    type="number"
                    min="0"
                    step="1"
                    value={form.stockQuantity}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, stockQuantity: event.target.value }))
                    }
                    placeholder="0"
                  />
                  <span className="text-xs text-base-content/50">
                    Internal only. Not shown on the storefront.
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section id="description" className="card bg-base-100 border border-base-300 scroll-mt-6">
            <div className="card-body gap-4">
              <h2 className="text-lg font-semibold">Description</h2>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Description</span>
                <Textarea
                  value={form.description}
                  onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                  placeholder="Product details, materials, and story"
                  rows={5}
                />
              </div>
            </div>
          </section>

          <section id="details" className="card bg-base-100 border border-base-300 scroll-mt-6">
            <div className="card-body gap-4">
              <h2 className="text-lg font-semibold">Materials & manufacturing</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Material info (optional)</span>
                  <Textarea
                    value={form.materialInfo}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, materialInfo: event.target.value }))
                    }
                    placeholder="Fabrics, trims, hardware"
                    rows={5}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Manufacturing info (optional)</span>
                  <Textarea
                    value={form.manufacturingInfo}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, manufacturingInfo: event.target.value }))
                    }
                    placeholder="Where and how it is made"
                    rows={5}
                  />
                </div>
              </div>
            </div>
          </section>

          <section id="images" className="card bg-base-100 border border-base-300 scroll-mt-6">
            <div className="card-body gap-4">
              <h2 className="text-lg font-semibold">Images</h2>
              <ImageUploader
                images={form.images}
                max={12}
                onChange={(images) =>
                  setForm((prev) => ({
                    ...prev,
                    images,
                    hoverImage:
                      prev.hoverImage && images.includes(prev.hoverImage) ? prev.hoverImage : null,
                  }))
                }
              />
            </div>
          </section>

          <section id="hover-image" className="card bg-base-100 border border-base-300 scroll-mt-6">
            <div className="card-body gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <h2 className="text-lg font-semibold">Hover image</h2>
                  <p className="text-sm text-base-content/70">
                    Choose the image shoppers see when they hover over this product card. If you
                    leave it unselected, the second image is used automatically. Products with only
                    one image have no hover image.
                  </p>
                </div>
                {form.hoverImage && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setForm((prev) => ({ ...prev, hoverImage: null }))}
                  >
                    Clear selection
                  </Button>
                )}
              </div>

              {form.images.length === 0 ? (
                <p className="text-sm text-base-content/50">
                  No images uploaded yet. Add images in the Images section first.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {form.images.map((image, index) => {
                      const selected = form.hoverImage === image;
                      return (
                        <Radio
                          key={image}
                          name="hover-image"
                          color="primary"
                          size="sm"
                          aria-label={`Hover image ${index + 1}`}
                          checked={selected}
                          onChange={() => setForm((prev) => ({ ...prev, hoverImage: image }))}
                          className="absolute top-2 left-2 z-10 bg-base-100"
                          wrapperClassName="relative w-full"
                          labelClassName="block w-full"
                          label={
                            <img
                              src={image}
                              alt=""
                              className={`aspect-square w-full rounded-lg border-2 object-cover ${
                                selected ? 'border-primary ring-2 ring-primary' : 'border-base-300'
                              }`}
                            />
                          }
                        />
                      );
                    })}
                  </div>
                  {form.images.length < 2 && (
                    <p className="text-xs text-base-content/50">
                      Add a second image to enable the hover swap on product cards.
                    </p>
                  )}
                </>
              )}
            </div>
          </section>

          <section id="organization" className="card bg-base-100 border border-base-300 scroll-mt-6">
            <div className="card-body gap-4">
              <h2 className="text-lg font-semibold">Categories & collections</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Categories</span>
                  <div className="max-h-64 overflow-y-auto space-y-1 bg-base-200 rounded-lg p-3">
                    {categories.length === 0 && (
                      <p className="text-sm text-base-content/50">No categories yet.</p>
                    )}
                    {categories.map((category) => (
                      <Checkbox
                        key={category.id}
                        color="primary"
                        size="sm"
                        wrapperClassName="py-1"
                        label={category.name}
                        checked={form.categoryIds.includes(category.id)}
                        onChange={() =>
                          setForm((prev) => ({
                            ...prev,
                            categoryIds: toggleId(prev.categoryIds, category.id),
                          }))
                        }
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Collections</span>
                  <div className="max-h-64 overflow-y-auto space-y-1 bg-base-200 rounded-lg p-3">
                    {collections.length === 0 && (
                      <p className="text-sm text-base-content/50">No collections yet.</p>
                    )}
                    {collections.map((collection) => (
                      <Checkbox
                        key={collection.id}
                        color="secondary"
                        size="sm"
                        wrapperClassName="py-1"
                        label={collection.name}
                        checked={form.collectionIds.includes(collection.id)}
                        onChange={() =>
                          setForm((prev) => ({
                            ...prev,
                            collectionIds: toggleId(prev.collectionIds, collection.id),
                          }))
                        }
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <div className="flex justify-end gap-2">
            <Button href="/admin/catalog/products" variant="outline">
              Back to products
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? <span className="loading loading-spinner loading-sm"></span> : 'Save changes'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
