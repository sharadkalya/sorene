import mongoose from 'mongoose';

export interface IWaitlistEntry {
  email?: string;
  whatsapp?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const WaitlistEntrySchema = new mongoose.Schema<IWaitlistEntry>(
  {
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
  },
  {
    timestamps: true,
  },
);

WaitlistEntrySchema.index({ email: 1 }, { unique: true, sparse: true });
WaitlistEntrySchema.index({ whatsapp: 1 });
WaitlistEntrySchema.index({ createdAt: -1 });

export default mongoose.models.WaitlistEntry ||
  mongoose.model<IWaitlistEntry>('WaitlistEntry', WaitlistEntrySchema);
