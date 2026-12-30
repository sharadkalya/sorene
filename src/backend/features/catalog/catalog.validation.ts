import { z } from 'zod';
import {
  DEFAULT_GST_MATERIAL_KEY,
  GST_MATERIAL_KEYS,
  GST_RATE_MAX_PERCENT,
  GST_RATE_MIN_PERCENT,
  HSN_CODE_PATTERN,
} from '@/common/gst/gst-material-mappings';
import {
  DEFAULT_DIMENSION_UNIT,
  DIMENSION_UNIT_VALUES,
  KEY_FEATURE_ICON_KEYS,
} from '@/common/product-features';
import { PRODUCT_STATUSES } from '@/common/product-status';
import {
  STOREFRONT_PRICE_FILTER_MAX,
  STOREFRONT_PRICE_FILTER_MIN,
} from '@/common/storefront';
import { STOREFRONT_SORTS } from './catalog.types';

/** Zod schemas for catalog inputs, reused at the API boundary. */

const imageUrl = z
  .string()
  .trim()
  .min(1, 'Image URL is required')
  .max(1000, 'Image URL is too long');

const nameField = (label: string) =>
  z.string().trim().min(1, `${label} name is required`).max(120, `${label} name cannot exceed 120 characters`);

const descriptionField = z
  .string()
  .trim()
  .max(600, 'Description cannot exceed 600 characters')
  .optional();

export const categoryInputSchema = z.object({
  name: nameField('Category'),
  description: descriptionField,
  imageUrl: imageUrl.optional(),
  isActive: z.boolean().optional(),
});

export const collectionInputSchema = z.object({
  name: nameField('Collection'),
  description: descriptionField,
  imageUrl: imageUrl.optional(),
  isActive: z.boolean().optional(),
});

const productNameField = z
  .string()
  .trim()
  .min(1, 'Name is required')
  .max(160, 'Name cannot exceed 160 characters');
const productDescriptionField = z.string().trim();
const productPriceField = z.coerce.number().min(0, 'Price cannot be negative');
const productCompareAtPriceField = z.coerce
  .number()
  .min(0, 'Compare-at price cannot be negative')
  .nullable();
const productImagesField = z.array(imageUrl).max(12, 'A product can have at most 12 images');
const productHoverImageField = imageUrl.nullable();
const productLifestyleImageField = imageUrl.nullable();
const productCutoutImageField = imageUrl
  .refine(
    (value) => /\.(png|webp)(?:$|[?#])/i.test(value),
    'Transparent background photo must be a PNG or WebP image',
  )
  .nullable();
const productPouchImageField = imageUrl.nullable();
const productCategoriesField = z.array(z.string().min(1)).max(30, 'Too many categories');
const productCollectionsField = z.array(z.string().min(1)).max(30, 'Too many collections');
const productStatusField = z.enum(PRODUCT_STATUSES);
const productFeaturedField = z.boolean();
const productMaterialInfoField = z
  .string()
  .trim()
  .max(500, 'Material info cannot exceed 500 characters');
const productManufacturingInfoField = z
  .string()
  .trim()
  .max(500, 'Manufacturing info cannot exceed 500 characters');
const productStockQuantityField = z.coerce
  .number()
  .int('Stock quantity must be a whole number')
  .min(0, 'Stock quantity cannot be negative');
const productColorField = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Color name is required')
      .max(60, 'Color name cannot exceed 60 characters'),
    hex: z
      .string()
      .trim()
      .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Hex code must look like #fff or #ffffff'),
  })
  .nullable();
const productKeyFeaturesField = z
  .array(
    z.object({
      icon: z.enum(KEY_FEATURE_ICON_KEYS).nullable().default(null),
      title: z
        .string()
        .trim()
        .min(1, 'Key feature title is required')
        .max(300, 'Key feature title cannot exceed 300 characters'),
      info: z
        .string()
        .trim()
        .max(500, 'Key feature info cannot exceed 500 characters')
        .default(''),
    }),
  )
  .max(20, 'A product can have at most 20 key features');
const productDimensionsField = z
  .object({
    unit: z.enum(DIMENSION_UNIT_VALUES).default(DEFAULT_DIMENSION_UNIT),
    length: z.coerce
      .number()
      .finite('Length must be a number')
      .positive('Length must be greater than 0'),
    width: z.coerce
      .number()
      .finite('Width must be a number')
      .positive('Width must be greater than 0'),
    height: z.coerce
      .number()
      .finite('Height must be a number')
      .positive('Height must be greater than 0'),
  })
  .nullable();
const productSpecificationsField = z
  .array(
    z.object({
      label: z
        .string()
        .trim()
        .min(1, 'Specification label is required')
        .max(120, 'Specification label cannot exceed 120 characters'),
      value: z
        .string()
        .trim()
        .min(1, 'Specification value is required')
        .max(500, 'Specification value cannot exceed 500 characters'),
    }),
  )
  .max(30, 'A product can have at most 30 specifications');
const productWhatsIncludedField = z
  .array(
    z
      .string()
      .trim()
      .min(1, 'Included item cannot be empty')
      .max(300, 'Included item cannot exceed 300 characters'),
  )
  .max(30, 'A product can list at most 30 included items');
const productDeliveryInfoField = z
  .string()
  .trim()
  .max(2000, 'Delivery info cannot exceed 2000 characters');
const productReturnAllowedField = z.boolean();
const productExchangeAllowedField = z.boolean();
const productReturnPeriodDaysField = z.union([
  z.coerce
    .number()
    .int('Return period must be a whole number of days')
    .min(1, 'Return period must be at least 1 day')
    .max(365, 'Return period cannot exceed 365 days'),
  z.null(),
]);
const productExchangePeriodDaysField = z.union([
  z.coerce
    .number()
    .int('Exchange period must be a whole number of days')
    .min(1, 'Exchange period must be at least 1 day')
    .max(365, 'Exchange period cannot exceed 365 days'),
  z.null(),
]);
const productWarrantyInfoField = z
  .string()
  .trim()
  .max(2000, 'Warranty info cannot exceed 2000 characters');
const productPrimaryMaterialField = z.enum(GST_MATERIAL_KEYS);
const productHsnCodeField = z.preprocess(
  (value) => (value === '' ? null : value),
  z
    .union([
      z
        .string()
        .trim()
        .regex(HSN_CODE_PATTERN, 'HSN code must be 4 to 8 digits'),
      z.null(),
    ])
    .optional(),
);
const productGstRateField = z.preprocess(
  (value) => {
    if (value === '' || value === null) return null;
    if (typeof value === 'string') return Number(value);
    return value;
  },
  z
    .union([
      z
        .number()
        .finite('GST rate must be a number')
        .min(GST_RATE_MIN_PERCENT, 'GST rate cannot be negative')
        .max(GST_RATE_MAX_PERCENT, 'GST rate cannot exceed 100'),
      z.null(),
    ])
    .optional(),
);
const productFaqsField = z
  .array(
    z.object({
      question: z
        .string()
        .trim()
        .min(1, 'FAQ question is required')
        .max(300, 'FAQ question cannot exceed 300 characters'),
      answer: z
        .string()
        .trim()
        .min(1, 'FAQ answer is required')
        .max(2000, 'FAQ answer cannot exceed 2000 characters'),
    }),
  )
  .max(20, 'A product can have at most 20 FAQs');
const productRelatedProductsField = z
  .array(z.string().trim().min(1, 'Related product id is required'))
  .max(12, 'A product can have at most 12 related products');

export const productCreateSchema = z
  .object({
    name: productNameField,
    description: productDescriptionField.default(''),
    price: productPriceField.default(0),
    compareAtPrice: productCompareAtPriceField.optional(),
    images: productImagesField.default([]),
    hoverImage: productHoverImageField.optional(),
    lifestyleImage: productLifestyleImageField.optional(),
    cutoutImage: productCutoutImageField.optional(),
    pouchImage: productPouchImageField.optional(),
    categories: productCategoriesField.default([]),
    collections: productCollectionsField.default([]),
    status: productStatusField.default('draft'),
    featured: productFeaturedField.default(false),
    materialInfo: productMaterialInfoField.optional(),
    manufacturingInfo: productManufacturingInfoField.optional(),
    primaryMaterial: productPrimaryMaterialField.default(DEFAULT_GST_MATERIAL_KEY),
    color: productColorField.optional(),
    stockQuantity: productStockQuantityField.default(0),
    keyFeatures: productKeyFeaturesField.default([]),
    dimensions: productDimensionsField.default(null),
    specifications: productSpecificationsField.default([]),
    whatsIncluded: productWhatsIncludedField.default([]),
    deliveryInfo: productDeliveryInfoField.default(''),
    returnAllowed: productReturnAllowedField.default(true),
    returnPeriodDays: productReturnPeriodDaysField.default(7),
    exchangeAllowed: productExchangeAllowedField.default(true),
    exchangePeriodDays: productExchangePeriodDaysField.default(7),
    warrantyInfo: productWarrantyInfoField.default(''),
    faqs: productFaqsField.default([]),
    hsnCode: productHsnCodeField,
    gstRatePercent: productGstRateField,
    relatedProducts: productRelatedProductsField.default([]),
  })
  .superRefine((data, ctx) => {
    if (data.returnAllowed && data.returnPeriodDays === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['returnPeriodDays'],
        message: 'Return period is required when returns are allowed.',
      });
    }
    if (data.exchangeAllowed && data.exchangePeriodDays === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['exchangePeriodDays'],
        message: 'Exchange period is required when exchanges are allowed.',
      });
    }
  });

export const productUpdateSchema = z.object({
  name: productNameField.optional(),
  description: productDescriptionField.optional(),
  price: productPriceField.optional(),
  compareAtPrice: productCompareAtPriceField.optional(),
  images: productImagesField.optional(),
  hoverImage: productHoverImageField.optional(),
  lifestyleImage: productLifestyleImageField.optional(),
  cutoutImage: productCutoutImageField.optional(),
  pouchImage: productPouchImageField.optional(),
  categories: productCategoriesField.optional(),
  collections: productCollectionsField.optional(),
  status: productStatusField.optional(),
  featured: productFeaturedField.optional(),
  materialInfo: productMaterialInfoField.optional(),
  manufacturingInfo: productManufacturingInfoField.optional(),
  primaryMaterial: productPrimaryMaterialField.optional(),
  color: productColorField.optional(),
  stockQuantity: productStockQuantityField.optional(),
  keyFeatures: productKeyFeaturesField.optional(),
  dimensions: productDimensionsField.optional(),
  specifications: productSpecificationsField.optional(),
  whatsIncluded: productWhatsIncludedField.optional(),
  deliveryInfo: productDeliveryInfoField.optional(),
  returnAllowed: productReturnAllowedField.optional(),
  returnPeriodDays: productReturnPeriodDaysField.optional(),
  exchangeAllowed: productExchangeAllowedField.optional(),
  exchangePeriodDays: productExchangePeriodDaysField.optional(),
  warrantyInfo: productWarrantyInfoField.optional(),
  faqs: productFaqsField.optional(),
  hsnCode: productHsnCodeField,
  gstRatePercent: productGstRateField,
  relatedProducts: productRelatedProductsField.optional(),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type CollectionInput = z.infer<typeof collectionInputSchema>;
export type ProductCreateInput = z.infer<typeof productCreateSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;

export const storefrontSortSchema = z.enum(STOREFRONT_SORTS);

const slugListField = z.union([z.string(), z.array(z.string())]).optional();
const optionalPrice = z.preprocess(
  (value) => (value === '' || value === null ? undefined : value),
  z.coerce
    .number()
    .min(
      STOREFRONT_PRICE_FILTER_MIN,
      `Price cannot be less than ₹${STOREFRONT_PRICE_FILTER_MIN}`,
    )
    .max(
      STOREFRONT_PRICE_FILTER_MAX,
      `Price cannot exceed ₹${STOREFRONT_PRICE_FILTER_MAX}`,
    )
    .optional(),
);
const optionalSort = z.preprocess(
  (value) => (value === '' || value === null ? undefined : value),
  storefrontSortSchema.optional(),
);

export const storefrontCatalogQuerySchema = z
  .object({
    category: slugListField,
    collection: slugListField,
    q: z.string().trim().max(200, 'Search query is too long').optional(),
    minPrice: optionalPrice,
    maxPrice: optionalPrice,
    sort: optionalSort,
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    { message: 'Minimum price cannot exceed maximum price', path: ['minPrice'] },
  );

export type StorefrontCatalogQuery = z.infer<typeof storefrontCatalogQuerySchema>;

export function formatIssues(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join('; ');
}
