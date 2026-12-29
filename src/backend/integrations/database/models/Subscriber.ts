import mongoose from 'mongoose';

export interface ISubscriber {
  name?: string;
  email?: string;
  whatsapp?: string;
  discountCode?: string;
  count: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const SubscriberSchema = new mongoose.Schema<ISubscriber>(
  {
    name: {
      type: String,
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email address is too long'],
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    whatsapp: {
      type: String,
      trim: true,
      maxlength: [30, 'WhatsApp number is too long'],
    },
    discountCode: {
      type: String,
      trim: true,
      default: '',
    },
    count: {
      type: Number,
      default: 1,
      min: [1, 'Count must be at least 1'],
    },
  },
  {
    timestamps: true,
  },
);

SubscriberSchema.index({ email: 1 }, { unique: true, sparse: true });
SubscriberSchema.index({ whatsapp: 1 });
SubscriberSchema.index({ createdAt: -1 });

export default mongoose.models.Subscriber ||
  mongoose.model<ISubscriber>('Subscriber', SubscriberSchema);
