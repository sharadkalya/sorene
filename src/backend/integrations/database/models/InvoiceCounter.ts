import mongoose, { Schema } from 'mongoose';

export interface IInvoiceCounter {
  _id: string;
  sequence: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const InvoiceCounterSchema = new Schema<IInvoiceCounter>(
  {
    _id: { type: String, required: true },
    sequence: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true },
);

export default mongoose.models.InvoiceCounter ||
  mongoose.model<IInvoiceCounter>('InvoiceCounter', InvoiceCounterSchema);
