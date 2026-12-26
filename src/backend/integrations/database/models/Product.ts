import mongoose, { Schema, type Types } from 'mongoose';
import { PRODUCT_STATUSES, type ProductStatus } from '@/common/product-status';

export type { ProductStatus };

export interface IProductColor {
  name: string;
  hex: string;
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
  color?: IProductColor | null;
  stockQuantity?: number;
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
