/** API response shapes for the orders feature (no raw DB fields). */

export const ORDER_STATUSES = [
  'pending',
  'processing',
  'ready_to_dispatch',
  'dispatched',
  'out_for_delivery',
  'delivered',
  'cancellation_requested',
  'cancelled',
  'refunded',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const RETURN_STATUSES = [
  'return_requested',
  'return_approved',
  'return_rejected',
  'pickup_scheduled',
  'picked_up',
  'returned',
  'refunded',
] as const;

export type ReturnStatus = (typeof RETURN_STATUSES)[number];

export interface OrderItemRecord {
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

export interface OrderAddressRecord {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderPaymentRecord {
  provider: string;
  providerPaymentId?: string;
  amountInPaise: number;
  currency: string;
  paidAt?: string;
}

export interface OrderReturnRecord {
  status: ReturnStatus;
  requestedAt: string;
  adminNote?: string;
  decidedAt?: string;
}

export type InvoiceSupplyType = 'intra_state' | 'inter_state';

export interface InvoiceSellerRecord {
  legalName: string;
  tradeName: string;
  constitution: string;
  gstin: string;
  registeredAddress: string;
  registeredState: string;
  registeredStateCode: string;
}

export interface InvoiceCustomerRecord {
  name: string;
  phone: string;
  email?: string;
  gstin?: string;
}

export interface InvoiceItemRecord {
  slug: string;
  name: string;
  description: string;
  hsnCode: string | null;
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

export interface InvoiceTotalsRecord {
  totalPaise: number;
  taxableValuePaise: number;
  gstPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalTaxPaise: number;
}

export interface OrderInvoiceRecord {
  number: string;
  financialYear: string;
  issueDate: string;
  placeOfSupply: string;
  supplyType: InvoiceSupplyType;
  seller: InvoiceSellerRecord;
  customer: InvoiceCustomerRecord;
  billingAddress: OrderAddressRecord;
  shippingAddress: OrderAddressRecord;
  items: InvoiceItemRecord[];
  totals: InvoiceTotalsRecord;
  shippingIncluded: boolean;
}

/** Safe customer-facing order shape - never includes the customer id/phone. */
export interface OrderRecord {
  id: string;
  number: string;
  status: OrderStatus;
  items: OrderItemRecord[];
  subtotal: number;
  total: number;
  createdAt: string;
  deliveredAt?: string;
  address: OrderAddressRecord;
  payment?: OrderPaymentRecord;
  return?: OrderReturnRecord;
  invoice?: OrderInvoiceRecord;
  /** ISO deadline for requesting a return; present only when the order is returnable. */
  returnableUntil?: string;
}

/** Admin shape that adds the owning customer identity for support/ops. */
export interface AdminOrderRecord extends OrderRecord {
  customerId: string;
  customerPhone: string;
  customerName?: string;
}
