'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type {
  AdminProductRecord,
  CategoryRecord,
  CollectionRecord,
  ProductFaq,
  ProductSpecification,
  ProductStatus,
} from '@/backend/features/catalog/catalog.types';
import {
  DEFAULT_DIMENSION_UNIT,
  type DimensionUnit,
  type ProductKeyFeature,
} from '@/common/product-features';
import {
  DEFAULT_GST_MATERIAL_KEY,
  GST_MATERIAL_MAPPINGS,
  getGstMaterialMapping,
  isGstMaterialKey,
  type GstMaterialKey,
} from '@/common/gst/gst-material-mappings';
import { findImageAssetByUrl } from '@/common/media';
import Button from '@/frontend/components/Button';
import Checkbox from '@/frontend/components/Checkbox';
import ColorInput from '@/frontend/components/ColorInput';
import Radio from '@/frontend/components/Radio';
import ResponsiveImage from '@/frontend/components/ResponsiveImage';
import Select from '@/frontend/components/Select';
import Switch from '@/frontend/components/Switch';
import Textarea from '@/frontend/components/Textarea';
import TextInput from '@/frontend/components/TextInput';
import { PRODUCT_STATUS_OPTIONS } from '@/frontend/features/catalog/product-status';
import ImageUploader from './ImageUploader';
import {
  ProductLifestyleImageSection,
  ProductUploadImageSection,
} from './ProductPhotoSections';
import {
  ProductDimensionsSection,
  ProductFaqsSection,
  ProductFeaturesSection,
  ProductPoliciesSection,
  ProductRelatedSection,
  type ProductPoliciesForm,
} from './ProductEditorSections';
import { updateProduct, type UpdateProductInput } from './api';

const SECTIONS = [
  { id: 'basics', label: 'Basics' },
  { id: 'color', label: 'Color' },
  { id: 'pricing', label: 'Pricing & stock' },
  { id: 'description', label: 'Description' },
  { id: 'details', label: 'Materials & manufacturing' },
  { id: 'features', label: 'Features & package' },
  { id: 'dimensions', label: 'Dimensions' },
  { id: 'policies', label: 'Delivery, returns & warranty' },
  { id: 'faqs', label: 'FAQs' },
  { id: 'images', label: 'Images' },
  { id: 'hover-image', label: 'Hover image' },
  { id: 'lifestyle-image', label: 'Lifestyle photo' },
  { id: 'cutout-image', label: 'Transparent background' },
  { id: 'pouch-image', label: 'Pouch photo' },
  { id: 'related', label: 'Related products' },
  { id: 'organization', label: 'Categories & collections' },
  { id: 'gst', label: 'GST & HSN' },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

const FIRST_SECTION: SectionId = SECTIONS[0].id;
const LAST_SECTION: SectionId = SECTIONS[SECTIONS.length - 1].id;
const SECTION_OFFSET = 96;

interface ProductEditorProps {
  product: AdminProductRecord;
  categories: CategoryRecord[];
  collections: CollectionRecord[];
  products?: AdminProductRecord[];
}

interface ProductForm extends ProductPoliciesForm {
  name: string;
  description: string;
  price: string;
  compareAtPrice: string;
  images: string[];
  hoverImage: string | null;
  lifestyleImage: string | null;
  cutoutImage: string | null;
  pouchImage: string | null;
  categoryIds: string[];
  collectionIds: string[];
  status: ProductStatus;
  featured: boolean;
  materialInfo: string;
  manufacturingInfo: string;
  primaryMaterial: GstMaterialKey;
  colorName: string;
  colorHex: string;
  hsnCode: string;
  gstRatePercent: string;
  hsnManualOverride: boolean;
  gstRateManualOverride: boolean;
  stockQuantity: string;
  keyFeatures: ProductKeyFeature[];
  dimensionsUnit: DimensionUnit;
  dimensionsLength: string;
  dimensionsWidth: string;
  dimensionsHeight: string;
  specifications: ProductSpecification[];
  whatsIncluded: string[];
  faqs: ProductFaq[];
  relatedProductIds: string[];
}

function isNearBottom(): boolean {
  return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
}

function editableKeyFeatures(features: ProductKeyFeature[] | undefined): ProductKeyFeature[] {
  return (features ?? []).flatMap((feature) => {
    const title = typeof feature?.title === 'string' ? feature.title : '';
    const info = typeof feature?.info === 'string' ? feature.info : '';
    if (!title && !info) return [];
    return [{ icon: feature?.icon ?? null, title, info }];
  });
}

function dimensionValue(value: number | null | undefined): string {
  return value == null ? '' : String(value);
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

function parsePeriodDays(input: string, label: string): number | null | string {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const value = Number(trimmed);
  if (!Number.isInteger(value) || value < 1 || value > 365) {
    return `${label} must be a whole number between 1 and 365.`;
  }
  return value;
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

  const hsnCode = form.hsnCode.trim();
  if (hsnCode && !/^\d{4,8}$/.test(hsnCode)) {
    return 'HSN code must be 4 to 8 digits.';
  }

  let gstRatePercent: number | null = null;
  if (form.gstRatePercent.trim()) {
    gstRatePercent = Number(form.gstRatePercent);
    if (!Number.isFinite(gstRatePercent) || gstRatePercent < 0 || gstRatePercent > 100) {
      return 'GST rate must be between 0 and 100.';
    }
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

  const returnPeriodDays = parsePeriodDays(form.returnPeriodDays, 'Return period');
  if (typeof returnPeriodDays === 'string') return returnPeriodDays;
  if (form.returnAllowed && returnPeriodDays === null) {
    return 'Return period is required when returns are allowed.';
  }
  const exchangePeriodDays = parsePeriodDays(form.exchangePeriodDays, 'Exchange period');
  if (typeof exchangePeriodDays === 'string') return exchangePeriodDays;
  if (form.exchangeAllowed && exchangePeriodDays === null) {
    return 'Exchange period is required when exchanges are allowed.';
  }

  const keyFeatures = form.keyFeatures
    .map((entry) => ({
      icon: entry.icon ?? null,
      title: entry.title.trim(),
      info: entry.info.trim(),
    }))
    .filter((entry) => entry.title);
  const dimensionValues = [form.dimensionsLength, form.dimensionsWidth, form.dimensionsHeight].map(
    (value) => value.trim(),
  );
  let dimensions: UpdateProductInput['dimensions'] = null;
  if (dimensionValues.some(Boolean)) {
    if (dimensionValues.some((value) => !value)) {
      return 'Enter length, width and height, or leave all dimensions empty.';
    }
    const [length, width, height] = dimensionValues.map(Number);
    if (![length, width, height].every((value) => Number.isFinite(value) && value > 0)) {
      return 'Dimensions must be positive numbers.';
    }
    dimensions = { unit: form.dimensionsUnit, length, width, height };
  }
  const whatsIncluded = form.whatsIncluded.map((entry) => entry.trim()).filter(Boolean);
  const specifications: ProductSpecification[] = [];
  for (const item of form.specifications) {
    const label = item.label.trim();
    const value = item.value.trim();
    if (!label && !value) continue;
    if (!label || !value) return 'Each specification needs both a label and a value.';
    specifications.push({ label, value });
  }
  const faqs: ProductFaq[] = [];
  for (const faq of form.faqs) {
    const question = faq.question.trim();
    const answer = faq.answer.trim();
    if (!question && !answer) continue;
    if (!question || !answer) return 'Each FAQ needs both a question and an answer.';
    faqs.push({ question, answer });
  }

  return {
    name,
    description: form.description.trim(),
    price,
    compareAtPrice,
    images: form.images,
    hoverImage: form.hoverImage,
    lifestyleImage: form.lifestyleImage,
    cutoutImage: form.cutoutImage,
    pouchImage: form.pouchImage,
    categories: form.categoryIds,
    collections: form.collectionIds,
    status: form.status,
    featured: form.featured,
    materialInfo: form.materialInfo.trim(),
    manufacturingInfo: form.manufacturingInfo.trim(),
    primaryMaterial: form.primaryMaterial,
    color,
    stockQuantity,
    keyFeatures,
    dimensions,
    specifications,
    whatsIncluded,
    deliveryInfo: form.deliveryInfo.trim(),
    returnAllowed: form.returnAllowed,
    returnPeriodDays,
    exchangeAllowed: form.exchangeAllowed,
    exchangePeriodDays,
    warrantyInfo: form.warrantyInfo.trim(),
    faqs,
    hsnCode: hsnCode || null,
    gstRatePercent,
    relatedProducts: form.relatedProductIds,
  };
}

/**
 * Full product editor with a sticky section index. Scrolling updates the active
 * section, and clicking an index item jumps to that section.
 */
export default function ProductEditor({
  product,
  categories,
  collections,
  products = [],
}: ProductEditorProps) {
  const router = useRouter();
  const [form, setForm] = useState<ProductForm>(() => {
    const primaryMaterial =
      product.primaryMaterial && isGstMaterialKey(product.primaryMaterial)
        ? product.primaryMaterial
        : DEFAULT_GST_MATERIAL_KEY;
    const mapping = getGstMaterialMapping(primaryMaterial);
    const storedHsnCode = product.hsnCode?.trim() ?? '';
    const storedGstRate = product.gstRatePercent;
    return {
      name: product.name,
      description: product.description,
      price: String(product.price),
      compareAtPrice: product.compareAtPrice != null ? String(product.compareAtPrice) : '',
      images: product.images,
      hoverImage: product.hoverImage ?? null,
      lifestyleImage: product.lifestyleImage ?? null,
      cutoutImage: product.cutoutImage ?? null,
      pouchImage: product.pouchImage ?? null,
      categoryIds: product.categories.map((category) => category.id),
      collectionIds: product.collections.map((collection) => collection.id),
      status: product.status,
      featured: product.featured,
      materialInfo: product.materialInfo ?? '',
      manufacturingInfo: product.manufacturingInfo ?? '',
      primaryMaterial,
      colorName: product.color?.name ?? '',
      colorHex: product.color?.hex ?? '',
      hsnCode: storedHsnCode || mapping?.hsnCode || '',
      gstRatePercent:
        storedGstRate != null
          ? String(storedGstRate)
          : mapping?.gstRatePercent != null
            ? String(mapping.gstRatePercent)
            : '',
      hsnManualOverride:
        Boolean(storedHsnCode) && storedHsnCode !== (mapping?.hsnCode ?? ''),
      gstRateManualOverride:
        storedGstRate != null && storedGstRate !== mapping?.gstRatePercent,
      stockQuantity: String(product.stockQuantity ?? 0),
      keyFeatures: editableKeyFeatures(product.keyFeatures),
      dimensionsUnit: product.dimensions?.unit ?? DEFAULT_DIMENSION_UNIT,
      dimensionsLength: dimensionValue(product.dimensions?.length),
      dimensionsWidth: dimensionValue(product.dimensions?.width),
      dimensionsHeight: dimensionValue(product.dimensions?.height),
      specifications: (product.specifications ?? []).map((item) => ({ ...item })),
      whatsIncluded: [...(product.whatsIncluded ?? [])],
      deliveryInfo: product.deliveryInfo ?? '',
      returnAllowed: product.returnAllowed ?? false,
      returnPeriodDays:
        product.returnPeriodDays != null ? String(product.returnPeriodDays) : '',
      exchangeAllowed: product.exchangeAllowed ?? false,
      exchangePeriodDays:
        product.exchangePeriodDays != null ? String(product.exchangePeriodDays) : '',
      warrantyInfo: product.warrantyInfo ?? '',
      faqs: (product.faqs ?? []).map((faq) => ({ ...faq })),
      relatedProductIds: [...(product.relatedProducts ?? [])],
    };
  });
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

  const selectedGstMapping = getGstMaterialMapping(form.primaryMaterial);
  const hsnStatus = form.hsnManualOverride
    ? 'HSN: manual override'
    : selectedGstMapping?.hsnCode
      ? 'HSN: default suggestion'
      : 'HSN: not configured';
  const gstRateStatus = form.gstRateManualOverride
    ? 'GST: manual override'
    : selectedGstMapping?.gstRatePercent != null
      ? 'GST: default suggestion'
      : 'GST: not configured';

  const handlePrimaryMaterialChange = (primaryMaterial: GstMaterialKey) => {
    setForm((prev) => {
      const mapping = getGstMaterialMapping(primaryMaterial);
      return {
        ...prev,
        primaryMaterial,
        hsnCode: prev.hsnManualOverride ? prev.hsnCode : mapping?.hsnCode ?? '',
        gstRatePercent: prev.gstRateManualOverride
          ? prev.gstRatePercent
          : mapping?.gstRatePercent != null
            ? String(mapping.gstRatePercent)
            : '',
      };
    });
  };

  const handleResetGstDefaults = () => {
    setForm((prev) => {
      const mapping = getGstMaterialMapping(prev.primaryMaterial);
      return {
        ...prev,
        hsnCode: mapping?.hsnCode ?? '',
        gstRatePercent:
          mapping?.gstRatePercent != null ? String(mapping.gstRatePercent) : '',
        hsnManualOverride: false,
        gstRateManualOverride: false,
      };
    });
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
                    aria-label="Status"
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
                description="Show this product in the Featured listing."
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
                  <span className="text-sm font-medium">Price (INR, incl. GST &amp; shipping)</span>
                  <TextInput
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(event) => setForm((prev) => ({ ...prev, price: event.target.value }))}
                    placeholder="0.00"
                  />
                  <p className="text-xs text-base-content/60">
                    Final customer price inclusive of applicable GST and shipping.
                  </p>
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

          <ProductFeaturesSection
            keyFeatures={form.keyFeatures}
            specifications={form.specifications}
            whatsIncluded={form.whatsIncluded}
            onKeyFeaturesChange={(keyFeatures) =>
              setForm((prev) => ({ ...prev, keyFeatures }))
            }
            onSpecificationsChange={(specifications) =>
              setForm((prev) => ({ ...prev, specifications }))
            }
            onWhatsIncludedChange={(whatsIncluded) =>
              setForm((prev) => ({ ...prev, whatsIncluded }))
            }
          />

          <ProductDimensionsSection
            unit={form.dimensionsUnit}
            length={form.dimensionsLength}
            width={form.dimensionsWidth}
            height={form.dimensionsHeight}
            onUnitChange={(dimensionsUnit) => setForm((prev) => ({ ...prev, dimensionsUnit }))}
            onLengthChange={(dimensionsLength) =>
              setForm((prev) => ({ ...prev, dimensionsLength }))
            }
            onWidthChange={(dimensionsWidth) => setForm((prev) => ({ ...prev, dimensionsWidth }))}
            onHeightChange={(dimensionsHeight) =>
              setForm((prev) => ({ ...prev, dimensionsHeight }))
            }
          />

          <ProductPoliciesSection
            value={{
              deliveryInfo: form.deliveryInfo,
              returnAllowed: form.returnAllowed,
              returnPeriodDays: form.returnPeriodDays,
              exchangeAllowed: form.exchangeAllowed,
              exchangePeriodDays: form.exchangePeriodDays,
              warrantyInfo: form.warrantyInfo,
            }}
            onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
          />

          <ProductFaqsSection
            faqs={form.faqs}
            onChange={(faqs) => setForm((prev) => ({ ...prev, faqs }))}
          />

          <section id="images" className="card bg-base-100 border border-base-300 scroll-mt-6">
            <div className="card-body gap-4">
              <h2 className="text-lg font-semibold">Images</h2>
              <ImageUploader
                images={form.images}
                imageAssets={product.imageAssets ?? []}
                max={12}
                onChange={(images) =>
                  setForm((prev) => ({
                    ...prev,
                    images,
                    hoverImage:
                      prev.hoverImage && images.includes(prev.hoverImage) ? prev.hoverImage : null,
                    lifestyleImage:
                      prev.lifestyleImage && images.includes(prev.lifestyleImage)
                        ? prev.lifestyleImage
                        : null,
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
                            <ResponsiveImage
                              image={findImageAssetByUrl(product.imageAssets, image) ?? image}
                              alt=""
                              sizes="(min-width: 768px) 25vw, 50vw"
                              aspectRatio="1 / 1"
                              className={`w-full rounded-lg border-2 bg-base-200 object-contain ${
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

          <ProductLifestyleImageSection
            images={form.images}
            imageAssets={product.imageAssets ?? []}
            selected={form.lifestyleImage}
            onChange={(lifestyleImage) => setForm((prev) => ({ ...prev, lifestyleImage }))}
          />

          <ProductUploadImageSection
            id="cutout-image"
            title="Photo with transparent background"
            description="PNG or WebP. Turns on the morning to evening section."
            image={form.cutoutImage}
            accept="image/png,image/webp"
            onChange={(cutoutImage) => setForm((prev) => ({ ...prev, cutoutImage }))}
          />

          <ProductUploadImageSection
            id="pouch-image"
            title="Pouch photo"
            description="Without it, the closest pouch colour from settings is used."
            image={form.pouchImage}
            onChange={(pouchImage) => setForm((prev) => ({ ...prev, pouchImage }))}
          />

          <ProductRelatedSection
            products={products}
            currentProductId={product.id}
            selectedIds={form.relatedProductIds}
            onChange={(relatedProductIds) =>
              setForm((prev) => ({ ...prev, relatedProductIds }))
            }
          />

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

          <section id="gst" className="card bg-base-100 border border-base-300 scroll-mt-6">
            <div className="card-body gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <h2 className="text-lg font-semibold">GST &amp; HSN</h2>
                  <p className="text-sm text-base-content/70">
                    Provisional suggestions only. Material selection is not a definitive legal
                    classification; confirm the HSN code and GST rate before invoicing.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={handleResetGstDefaults}
                >
                  Reset to material defaults
                </Button>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Primary material</span>
                <Select
                  className="w-full"
                  value={form.primaryMaterial}
                  aria-label="Primary material"
                  onChange={(event) =>
                    handlePrimaryMaterialChange(event.target.value as GstMaterialKey)
                  }
                >
                  {GST_MATERIAL_MAPPINGS.map((mapping) => (
                    <option key={mapping.key} value={mapping.key}>
                      {mapping.label}
                    </option>
                  ))}
                </Select>
                {form.primaryMaterial === 'other' && (
                  <p className="text-xs text-base-content/60">
                    Other has no predefined HSN or GST rate. Configure both manually.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">HSN code</span>
                  <TextInput
                    type="text"
                    inputMode="numeric"
                    value={form.hsnCode}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        hsnCode: event.target.value,
                        hsnManualOverride: true,
                      }))
                    }
                    placeholder="4 to 8 digits"
                    aria-label="HSN code"
                    aria-describedby="hsn-status"
                  />
                  <p id="hsn-status" className="text-xs text-base-content/60">
                    {hsnStatus}
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">GST rate %</span>
                  <TextInput
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={form.gstRatePercent}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        gstRatePercent: event.target.value,
                        gstRateManualOverride: true,
                      }))
                    }
                    placeholder="e.g. 18"
                    aria-label="GST rate percent"
                    aria-describedby="gst-status"
                  />
                  <p id="gst-status" className="text-xs text-base-content/60">
                    {gstRateStatus}
                  </p>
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
