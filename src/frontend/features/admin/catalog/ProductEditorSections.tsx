'use client';

import type {
  AdminProductRecord,
  ProductFaq,
  ProductSpecification,
} from '@/backend/features/catalog/catalog.types';
import Button from '@/frontend/components/Button';
import Checkbox from '@/frontend/components/Checkbox';
import Switch from '@/frontend/components/Switch';
import TextInput from '@/frontend/components/TextInput';
import Textarea from '@/frontend/components/Textarea';

export interface ProductPoliciesForm {
  deliveryInfo: string;
  returnAllowed: boolean;
  returnPeriodDays: string;
  exchangeAllowed: boolean;
  exchangePeriodDays: string;
  warrantyInfo: string;
}

interface StringListEditorProps {
  label: string;
  itemLabel: string;
  items: string[];
  placeholder: string;
  addLabel: string;
  emptyText: string;
  onChange: (items: string[]) => void;
}

function StringListEditor({
  label,
  itemLabel,
  items,
  placeholder,
  addLabel,
  emptyText,
  onChange,
}: StringListEditorProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-medium">{label}</span>
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={() => onChange([...items, ''])}
        >
          {addLabel}
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-base-content/50">{emptyText}</p>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((item, index) => (
            <div key={index} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <TextInput
                type="text"
                value={item}
                onChange={(event) =>
                  onChange(
                    items.map((entry, entryIndex) =>
                      entryIndex === index ? event.target.value : entry,
                    ),
                  )
                }
                placeholder={placeholder}
                aria-label={`${itemLabel} ${index + 1}`}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="shrink-0 text-error"
                aria-label={`Remove ${itemLabel.toLowerCase()} ${index + 1}`}
                onClick={() => onChange(items.filter((_, entryIndex) => entryIndex !== index))}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SpecificationsEditor({
  items,
  onChange,
}: {
  items: ProductSpecification[];
  onChange: (items: ProductSpecification[]) => void;
}) {
  const updateItem = (index: number, patch: Partial<ProductSpecification>) => {
    onChange(
      items.map((item, entryIndex) =>
        entryIndex === index ? { ...item, ...patch } : item,
      ),
    );
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-medium">Specifications (optional)</span>
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={() => onChange([...items, { label: '', value: '' }])}
        >
          Add specification
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-base-content/50">No specifications added yet.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((item, index) => (
            <div
              key={index}
              className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] items-center gap-2"
            >
              <TextInput
                type="text"
                value={item.label}
                onChange={(event) => updateItem(index, { label: event.target.value })}
                placeholder="Label"
                aria-label={`Specification label ${index + 1}`}
              />
              <TextInput
                type="text"
                value={item.value}
                onChange={(event) => updateItem(index, { value: event.target.value })}
                placeholder="Value"
                aria-label={`Specification value ${index + 1}`}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-error"
                aria-label={`Remove specification ${index + 1}`}
                onClick={() => onChange(items.filter((_, entryIndex) => entryIndex !== index))}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface ProductFeaturesSectionProps {
  keyFeatures: string[];
  specifications: ProductSpecification[];
  whatsIncluded: string[];
  onKeyFeaturesChange: (items: string[]) => void;
  onSpecificationsChange: (items: ProductSpecification[]) => void;
  onWhatsIncludedChange: (items: string[]) => void;
}

export function ProductFeaturesSection({
  keyFeatures,
  specifications,
  whatsIncluded,
  onKeyFeaturesChange,
  onSpecificationsChange,
  onWhatsIncludedChange,
}: ProductFeaturesSectionProps) {
  return (
    <section id="features" className="card bg-base-100 border border-base-300 scroll-mt-6">
      <div className="card-body gap-4">
        <h2 className="text-lg font-semibold">Features & package</h2>
        <StringListEditor
          label="Key features (optional)"
          itemLabel="Key feature"
          items={keyFeatures}
          placeholder="Key feature"
          addLabel="Add key feature"
          emptyText="No key features added yet."
          onChange={onKeyFeaturesChange}
        />
        <StringListEditor
          label="What's included in the package (optional)"
          itemLabel="Included item"
          items={whatsIncluded}
          placeholder="Included item"
          addLabel="Add included item"
          emptyText="No package contents added yet."
          onChange={onWhatsIncludedChange}
        />
        <SpecificationsEditor items={specifications} onChange={onSpecificationsChange} />
      </div>
    </section>
  );
}

interface ProductPoliciesSectionProps {
  value: ProductPoliciesForm;
  onChange: (patch: Partial<ProductPoliciesForm>) => void;
}

export function ProductPoliciesSection({ value, onChange }: ProductPoliciesSectionProps) {
  return (
    <section id="policies" className="card bg-base-100 border border-base-300 scroll-mt-6">
      <div className="card-body gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">Delivery, returns & warranty</h2>
          <p className="text-sm text-base-content/70">
            Everything in this section is optional. Empty fields and disabled options stay hidden
            on the product page.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">Delivery information (optional)</span>
          <Textarea
            value={value.deliveryInfo}
            onChange={(event) => onChange({ deliveryInfo: event.target.value })}
            placeholder="Delivery details for this product"
            rows={4}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-3 rounded-box border border-base-300 p-4">
            <Switch
              label="Returns allowed"
              description="Show return information on the product page."
              checked={value.returnAllowed}
              onChange={(checked) => onChange({ returnAllowed: checked })}
            />
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">Return period (days)</span>
              <TextInput
                type="number"
                min="1"
                step="1"
                value={value.returnPeriodDays}
                onChange={(event) => onChange({ returnPeriodDays: event.target.value })}
                placeholder="7"
                aria-label="Return period (days)"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-box border border-base-300 p-4">
            <Switch
              label="Exchanges allowed"
              description="Show exchange information on the product page."
              checked={value.exchangeAllowed}
              onChange={(checked) => onChange({ exchangeAllowed: checked })}
            />
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">Exchange period (days)</span>
              <TextInput
                type="number"
                min="1"
                step="1"
                value={value.exchangePeriodDays}
                onChange={(event) => onChange({ exchangePeriodDays: event.target.value })}
                placeholder="7"
                aria-label="Exchange period (days)"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">Warranty information (optional)</span>
          <Textarea
            value={value.warrantyInfo}
            onChange={(event) => onChange({ warrantyInfo: event.target.value })}
            placeholder="Warranty details for this product"
            rows={4}
          />
        </div>
      </div>
    </section>
  );
}

interface ProductFaqsSectionProps {
  faqs: ProductFaq[];
  onChange: (faqs: ProductFaq[]) => void;
}

export function ProductFaqsSection({ faqs, onChange }: ProductFaqsSectionProps) {
  const updateFaq = (index: number, patch: Partial<ProductFaq>) => {
    onChange(
      faqs.map((faq, entryIndex) =>
        entryIndex === index ? { ...faq, ...patch } : faq,
      ),
    );
  };

  return (
    <section id="faqs" className="card bg-base-100 border border-base-300 scroll-mt-6">
      <div className="card-body gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold">FAQs</h2>
            <p className="text-sm text-base-content/70">
              Add question and answer pairs for this product. Leave empty to hide the section.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => onChange([...faqs, { question: '', answer: '' }])}
          >
            Add FAQ
          </Button>
        </div>

        {faqs.length === 0 ? (
          <p className="text-sm text-base-content/50">No FAQs added yet.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {faqs.map((faq, index) => (
              <div
                key={index}
                className="flex flex-col gap-3 rounded-box border border-base-300 p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">FAQ {index + 1}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-error"
                    aria-label={`Remove FAQ ${index + 1}`}
                    onClick={() => onChange(faqs.filter((_, entryIndex) => entryIndex !== index))}
                  >
                    Remove
                  </Button>
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Question</span>
                  <TextInput
                    type="text"
                    value={faq.question}
                    onChange={(event) => updateFaq(index, { question: event.target.value })}
                    placeholder="Question"
                    aria-label={`FAQ question ${index + 1}`}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Answer</span>
                  <Textarea
                    value={faq.answer}
                    onChange={(event) => updateFaq(index, { answer: event.target.value })}
                    placeholder="Answer"
                    rows={3}
                    aria-label={`FAQ answer ${index + 1}`}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

interface ProductRelatedSectionProps {
  products: AdminProductRecord[];
  currentProductId: string;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

export function ProductRelatedSection({
  products,
  currentProductId,
  selectedIds,
  onChange,
}: ProductRelatedSectionProps) {
  const options = products.filter((product) => product.id !== currentProductId);
  const toggle = (id: string) => {
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter((entry) => entry !== id)
        : [...selectedIds, id],
    );
  };

  return (
    <section id="related" className="card bg-base-100 border border-base-300 scroll-mt-6">
      <div className="card-body gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">Related products</h2>
          <p className="text-sm text-base-content/70">
            Choose up to 12 products to show in the related products section. Leave empty to hide
            it.
          </p>
        </div>
        <div className="max-h-64 overflow-y-auto space-y-1 bg-base-200 rounded-lg p-3">
          {options.length === 0 ? (
            <p className="text-sm text-base-content/50">No other products yet.</p>
          ) : (
            options.map((product) => (
              <Checkbox
                key={product.id}
                color="primary"
                size="sm"
                wrapperClassName="py-1"
                label={product.name}
                checked={selectedIds.includes(product.id)}
                disabled={!selectedIds.includes(product.id) && selectedIds.length >= 12}
                onChange={() => toggle(product.id)}
              />
            ))
          )}
        </div>
      </div>
    </section>
  );
}
