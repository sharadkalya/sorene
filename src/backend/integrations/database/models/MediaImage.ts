import mongoose, { Schema } from 'mongoose';
import {
  IMAGE_PROCESSING_STATUSES,
  type ImageProcessingStatus,
} from '@/common/media';

export interface IMediaImageVariant {
  key: string;
  url: string;
  width: number;
  height: number;
  format: string;
  size: number;
}

export interface IMediaImage {
  originalKey: string;
  originalUrl: string;
  originalWidth: number | null;
  originalHeight: number | null;
  originalFormat: string | null;
  originalSize: number;
  originalContentType: string;
  variants: IMediaImageVariant[];
  placeholder: string | null;
  status: ImageProcessingStatus;
  error: string | null;
  attempts: number;
  processingStartedAt: Date | null;
  processedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const MediaImageVariantSchema = new Schema<IMediaImageVariant>(
  {
    key: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    width: { type: Number, required: true, min: 1 },
    height: { type: Number, required: true, min: 1 },
    format: { type: String, required: true, trim: true },
    size: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const MediaImageSchema = new mongoose.Schema<IMediaImage>(
  {
    originalKey: { type: String, required: true, trim: true },
    originalUrl: { type: String, required: true, trim: true },
    originalWidth: { type: Number, default: null, min: 1 },
    originalHeight: { type: Number, default: null, min: 1 },
    originalFormat: { type: String, default: null, trim: true },
    originalSize: { type: Number, default: 0, min: 0 },
    originalContentType: { type: String, default: '', trim: true },
    variants: { type: [MediaImageVariantSchema], default: [] },
    placeholder: { type: String, default: null },
    status: {
      type: String,
      enum: [...IMAGE_PROCESSING_STATUSES],
      default: 'uploaded',
    },
    error: { type: String, default: null },
    attempts: { type: Number, default: 0, min: 0 },
    processingStartedAt: { type: Date, default: null },
    processedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  },
);

MediaImageSchema.index({ originalKey: 1 }, { unique: true });
MediaImageSchema.index({ originalUrl: 1 });
MediaImageSchema.index({ status: 1, processingStartedAt: 1 });

if (process.env.NODE_ENV !== 'production' && mongoose.models.MediaImage) {
  delete mongoose.models.MediaImage;
}

export default mongoose.models.MediaImage ||
  mongoose.model<IMediaImage>('MediaImage', MediaImageSchema);
