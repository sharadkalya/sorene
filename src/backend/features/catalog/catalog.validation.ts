import { z } from 'zod';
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

export const productCreateSchema = z.object({
  name: productNameField,
  description: productDescriptionField.default(''),
  price: productPriceField.default(0),
  compareAtPrice: productCompareAtPriceField.optional(),
  images: productImagesField.default([]),
  hoverImage: productHoverImageField.optional(),
  categories: productCategoriesField.default([]),
  collections: productCollectionsField.default([]),
  status: productStatusField.default('draft'),
  featured: productFeaturedField.default(false),
  materialInfo: productMaterialInfoField.optional(),
  manufacturingInfo: productManufacturingInfoField.optional(),
  color: productColorField.optional(),
  stockQuantity: productStockQuantityField.default(0),
});

export const productUpdateSchema = z.object({
  name: productNameField.optional(),
  description: productDescriptionField.optional(),
  price: productPriceField.optional(),
  compareAtPrice: productCompareAtPriceField.optional(),
  images: productImagesField.optional(),
  hoverImage: productHoverImageField.optional(),
  categories: productCategoriesField.optional(),
  collections: productCollectionsField.optional(),
  status: productStatusField.optional(),
  featured: productFeaturedField.optional(),
  materialInfo: productMaterialInfoField.optional(),
  manufacturingInfo: productManufacturingInfoField.optional(),
  color: productColorField.optional(),
  stockQuantity: productStockQuantityField.optional(),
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
