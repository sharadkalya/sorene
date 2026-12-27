import mongoose, { Schema, type Types } from 'mongoose';

export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'ready_to_dispatch'
  | 'dispatched'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancellation_requested'
  | 'cancelled'
  | 'refunded';

export interface IOrderItem {
  slug: string;
  name: string;
  description?: string;
  price: number;
  image: string;
  hsnCode?: string | null;
  gstRatePercent?: number | null;
  quantity: number;
  lineTotal: number;
}

export interface IOrderAddress {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface IOrderPayment {
  provider: string;
  providerPaymentId?: string;
  amountInPaise: number;
  currency: string;
  paidAt?: Date;
}

export type ReturnStatus =
  | 'return_requested'
  | 'return_approved'
  | 'return_rejected'
  | 'pickup_scheduled'
  | 'picked_up'
  | 'returned'
  | 'refunded';

export interface IOrderReturn {
  status: ReturnStatus;
  requestedAt: Date;
  adminNote?: string;
  decidedAt?: Date;
}

export type InvoiceSupplyType = 'intra_state' | 'inter_state';

export interface IOrderInvoiceSeller {
  legalName: string;
  tradeName: string;
  constitution: string;
  gstin: string;
  registeredAddress: string;
  registeredState: string;
  registeredStateCode: string;
}

export interface IOrderInvoiceCustomer {
  name: string;
  phone: string;
  email?: string;
  gstin?: string;
}

export interface IOrderInvoiceItem {
  slug: string;
  name: string;
  description: string;
  hsnCode?: string | null;
  quantity: number;
  unitPricePaise: number;
  lineTotalPaise: number;
  taxableValuePaise: number;
  gstRatePercent: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalTaxPaise: number;
}

export interface IOrderInvoiceTotals {
  totalPaise: number;
  taxableValuePaise: number;
  gstPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalTaxPaise: number;
}

export interface IOrderInvoice {
  number: string;
  financialYear: string;
  issueDate: Date;
  placeOfSupply: string;
  supplyType: InvoiceSupplyType;
  seller: IOrderInvoiceSeller;
  customer: IOrderInvoiceCustomer;
  billingAddress: IOrderAddress;
  shippingAddress: IOrderAddress;
  items: IOrderInvoiceItem[];
  totals: IOrderInvoiceTotals;
  shippingIncluded: boolean;
}

export interface IOrder {
  number: string;
  customerId: Types.ObjectId;
  customerPhone: string;
  address: IOrderAddress;
  items: IOrderItem[];
  subtotal: number;
  total: number;
  status: OrderStatus;
  payment?: IOrderPayment;
  deliveredAt?: Date;
  return?: IOrderReturn;
  invoice?: IOrderInvoice;
  createdAt?: Date;
  updatedAt?: Date;
}

const OrderItemSchema = new Schema<IOrderItem>(
  {
    slug: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, default: '' },
    hsnCode: { type: String, trim: true, default: null },
    gstRatePercent: { type: Number, default: null, min: 0, max: 100 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const OrderAddressSchema = new Schema<IOrderAddress>(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    line1: { type: String, required: true, trim: true },
    line2: { type: String, default: '' },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const OrderPaymentSchema = new Schema<IOrderPayment>(
  {
    provider: { type: String, required: true, trim: true },
    providerPaymentId: { type: String, trim: true },
    amountInPaise: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, trim: true, default: 'INR' },
    paidAt: { type: Date },
  },
  { _id: false },
);

const OrderReturnSchema = new Schema<IOrderReturn>(
  {
    status: {
      type: String,
      enum: [
        'return_requested',
        'return_approved',
        'return_rejected',
        'pickup_scheduled',
        'picked_up',
        'returned',
        'refunded',
      ],
      required: true,
    },
    requestedAt: { type: Date, required: true },
    adminNote: { type: String, trim: true },
    decidedAt: { type: Date },
  },
  { _id: false },
);

const OrderInvoiceSellerSchema = new Schema<IOrderInvoiceSeller>(
  {
    legalName: { type: String, required: true, trim: true },
    tradeName: { type: String, required: true, trim: true },
    constitution: { type: String, required: true, trim: true },
    gstin: { type: String, required: true, trim: true, uppercase: true },
    registeredAddress: { type: String, default: '' },
    registeredState: { type: String, required: true, trim: true },
    registeredStateCode: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const OrderInvoiceCustomerSchema = new Schema<IOrderInvoiceCustomer>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    gstin: { type: String, trim: true, uppercase: true },
  },
  { _id: false },
);

const OrderInvoiceItemSchema = new Schema<IOrderInvoiceItem>(
  {
    slug: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    hsnCode: { type: String, trim: true, default: null },
    quantity: { type: Number, required: true, min: 1 },
    unitPricePaise: { type: Number, required: true, min: 0 },
    lineTotalPaise: { type: Number, required: true, min: 0 },
    taxableValuePaise: { type: Number, required: true, min: 0 },
    gstRatePercent: { type: Number, required: true, min: 0, max: 100 },
    cgstPaise: { type: Number, required: true, min: 0 },
    sgstPaise: { type: Number, required: true, min: 0 },
    igstPaise: { type: Number, required: true, min: 0 },
    totalTaxPaise: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const OrderInvoiceTotalsSchema = new Schema<IOrderInvoiceTotals>(
  {
    totalPaise: { type: Number, required: true, min: 0 },
    taxableValuePaise: { type: Number, required: true, min: 0 },
    gstPaise: { type: Number, required: true, min: 0 },
    cgstPaise: { type: Number, required: true, min: 0 },
    sgstPaise: { type: Number, required: true, min: 0 },
    igstPaise: { type: Number, required: true, min: 0 },
    totalTaxPaise: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const OrderInvoiceSchema = new Schema<IOrderInvoice>(
  {
    number: { type: String, required: true, trim: true },
    financialYear: { type: String, required: true, trim: true },
    issueDate: { type: Date, required: true },
    placeOfSupply: { type: String, required: true, trim: true },
    supplyType: { type: String, enum: ['intra_state', 'inter_state'], required: true },
    seller: { type: OrderInvoiceSellerSchema, required: true },
    customer: { type: OrderInvoiceCustomerSchema, required: true },
    billingAddress: { type: OrderAddressSchema, required: true },
    shippingAddress: { type: OrderAddressSchema, required: true },
    items: { type: [OrderInvoiceItemSchema], required: true },
    totals: { type: OrderInvoiceTotalsSchema, required: true },
    shippingIncluded: { type: Boolean, required: true, default: true },
  },
  { _id: false },
);

const OrderSchema = new Schema<IOrder>(
  {
    number: { type: String, required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    customerPhone: { type: String, required: true, trim: true },
    address: { type: OrderAddressSchema, required: true },
    items: { type: [OrderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: [
        'pending',
        'processing',
        'ready_to_dispatch',
        'dispatched',
        'out_for_delivery',
        'delivered',
        'cancellation_requested',
        'cancelled',
        'refunded',
      ],
      default: 'pending',
    },
    payment: { type: OrderPaymentSchema },
    deliveredAt: { type: Date },
    return: { type: OrderReturnSchema },
    invoice: { type: OrderInvoiceSchema },
  },
  { timestamps: true },
);

OrderSchema.index({ number: 1 }, { unique: true });
OrderSchema.index({ 'invoice.number': 1 }, { unique: true, sparse: true });
OrderSchema.index({ customerId: 1 });
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.Order || mongoose.model<IOrder>('Order', OrderSchema);
