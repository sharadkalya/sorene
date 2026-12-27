import mongoose, { Schema, type Types } from 'mongoose';
import {
  GST_MATERIAL_KEYS,
  GST_RATE_MAX_PERCENT,
  GST_RATE_MIN_PERCENT,
  HSN_CODE_PATTERN,
  type GstMaterialKey,
} from '@/common/gst/gst-material-mappings';
import { PRODUCT_STATUSES, type ProductStatus } from '@/common/product-status';

export type { ProductStatus };

export interface IProductColor {
  name: string;
  hex: string;
}

export interface IProductSpecification {
  label: string;
  value: string;
}

export interface IProductFaq {
  question: string;
  answer: string;
}

export interface IProduct {
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  images: string[];
  hoverImage?: string | null;
  categories: Types.ObjectId[];
  collections: Types.ObjectId[];
  status: ProductStatus;
  featured: boolean;
  materialInfo?: string;
  manufacturingInfo?: string;
  primaryMaterial?: GstMaterialKey | null;
  color?: IProductColor | null;
  stockQuantity?: number;
  keyFeatures?: string[];
  specifications?: IProductSpecification[];
  whatsIncluded?: string[];
  deliveryInfo?: string;
  returnAllowed?: boolean;
  returnPeriodDays?: number | null;
  exchangeAllowed?: boolean;
  exchangePeriodDays?: number | null;
  warrantyInfo?: string;
  faqs?: IProductFaq[];
  hsnCode?: string | null;
  gstRatePercent?: number | null;
  relatedProducts?: Types.ObjectId[];
  createdAt?: Date;
  updatedAt?: Date;
}

const ProductColorSchema = new Schema<IProductColor>(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    hex: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const ProductSpecificationSchema = new Schema<IProductSpecification>(
  {
    label: { type: String, required: true, trim: true, maxlength: 120 },
    value: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { _id: false },
);

const ProductFaqSchema = new Schema<IProductFaq>(
  {
    question: { type: String, required: true, trim: true, maxlength: 300 },
    answer: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { _id: false },
);

const ProductSchema = new mongoose.Schema<IProduct>(
  {
    name: {
      type: String,
      required: [true, 'Please provide a name'],
      trim: true,
      maxlength: [160, 'Name cannot exceed 160 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    price: {
      type: Number,
      default: 0,
      min: [0, 'Price cannot be negative'],
    },
    compareAtPrice: {
      type: Number,
      default: null,
      min: [0, 'Compare-at price cannot be negative'],
    },
    images: {
      type: [String],
      default: [],
    },
    hoverImage: {
      type: String,
      trim: true,
      default: null,
      maxlength: [1000, 'Hover image URL is too long'],
    },
    categories: {
      type: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
      default: [],
    },
    collections: {
      type: [{ type: Schema.Types.ObjectId, ref: 'Collection' }],
      default: [],
    },
    status: {
      type: String,
      enum: [...PRODUCT_STATUSES],
      default: 'draft',
    },
    featured: {
      type: Boolean,
      default: false,
    },
    materialInfo: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Material info cannot exceed 500 characters'],
    },
    manufacturingInfo: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Manufacturing info cannot exceed 500 characters'],
    },
    primaryMaterial: {
      type: String,
      enum: [...GST_MATERIAL_KEYS],
      default: null,
    },
    color: {
      type: ProductColorSchema,
      default: null,
    },
    stockQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Stock quantity cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Stock quantity must be a whole number',
      },
    },
    keyFeatures: {
      type: [String],
      default: [],
    },
    specifications: {
      type: [ProductSpecificationSchema],
      default: [],
    },
    whatsIncluded: {
      type: [String],
      default: [],
    },
    deliveryInfo: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Delivery info cannot exceed 2000 characters'],
    },
    returnAllowed: {
      type: Boolean,
    },
    returnPeriodDays: {
      type: Number,
      default: null,
      min: [1, 'Return period must be at least 1 day'],
      max: [365, 'Return period cannot exceed 365 days'],
      validate: {
        validator: (value: number | null) => value === null || Number.isInteger(value),
        message: 'Return period must be a whole number of days',
      },
    },
    exchangeAllowed: {
      type: Boolean,
    },
    exchangePeriodDays: {
      type: Number,
      default: null,
      min: [1, 'Exchange period must be at least 1 day'],
      max: [365, 'Exchange period cannot exceed 365 days'],
      validate: {
        validator: (value: number | null) => value === null || Number.isInteger(value),
        message: 'Exchange period must be a whole number of days',
      },
    },
    warrantyInfo: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Warranty info cannot exceed 2000 characters'],
    },
    faqs: {
      type: [ProductFaqSchema],
      default: [],
    },
    hsnCode: {
      type: String,
      trim: true,
      default: null,
      match: [HSN_CODE_PATTERN, 'HSN code must be 4 to 8 digits'],
    },
    gstRatePercent: {
      type: Number,
      default: null,
      min: [GST_RATE_MIN_PERCENT, 'GST rate cannot be negative'],
      max: [GST_RATE_MAX_PERCENT, 'GST rate cannot exceed 100'],
    },
    relatedProducts: {
      type: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

ProductSchema.index({ slug: 1 });
ProductSchema.index({ status: 1, featured: -1, createdAt: -1 });

if (process.env.NODE_ENV !== 'production' && mongoose.models.Product) {
  delete mongoose.models.Product;
}

export default mongoose.models.Product ||
  mongoose.model<IProduct>('Product', ProductSchema);
