import { getMongoConnection } from '@/backend/integrations/database/connection';
import InvoiceCounterModel from '@/backend/integrations/database/models/InvoiceCounter';
import OrderModel, {
  type IOrderAddress,
  type IOrderInvoice,
  type IOrderItem,
  type IOrderPayment,
  type IOrderReturn,
  type OrderStatus,
} from '@/backend/integrations/database/models/Order';
import {
  formatInvoiceNumber,
  getFinancialYearLabel,
  type OrderInvoiceDraft,
} from './orders.invoice';
import type {
  AdminOrderRecord,
  OrderAddressRecord,
  OrderInvoiceRecord,
  OrderItemRecord,
  OrderPaymentRecord,
  OrderRecord,
  OrderReturnRecord,
  ReturnStatus,
} from './orders.types';

/**
 * Persistence for the orders feature. Every function awaits the shared
 * Mongoose connection before touching the model.
 */

export interface OrderItemData {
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

export interface OrderAddressData {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderPaymentData {
  provider: string;
  providerPaymentId?: string;
  amountInPaise: number;
  currency: string;
  paidAt?: string;
}

export interface OrderData {
  customerId: string;
  customerPhone: string;
  address: OrderAddressData;
  items: OrderItemData[];
  subtotal: number;
  total: number;
  payment?: OrderPaymentData;
  invoice?: OrderInvoiceDraft;
}

type CustomerIdLike = {
  _id?: { toString(): string };
  name?: string;
  phone?: string;
  toString?(): string;
};

type OrderDoc = {
  _id: { toString(): string };
  number: string;
  customerId: CustomerIdLike;
  customerPhone: string;
  address: IOrderAddress;
  items: IOrderItem[];
  subtotal: number;
  total: number;
  status: string;
  payment?: IOrderPayment;
  deliveredAt?: Date;
  return?: IOrderReturn;
  invoice?: IOrderInvoice;
  createdAt?: Date;
  updatedAt?: Date;
};

/** Legacy orders were created with `status: 'placed'` or `completed`; map them onto the current lifecycle. */
function normalizeStatus(status: unknown): OrderStatus {
  if (status === 'placed') return 'pending';
  if (status === 'completed') return 'delivered';
  return status as OrderStatus;
}

function toOrderItemRecord(item: IOrderItem): OrderItemRecord {
  return {
    slug: item.slug,
    name: item.name,
    description: item.description ?? undefined,
    price: item.price,
    image: item.image ?? '',
    hsnCode: item.hsnCode ?? null,
    gstRatePercent: item.gstRatePercent ?? null,
    quantity: item.quantity,
    lineTotal: item.lineTotal,
  };
}

function toOrderInvoiceRecord(invoice: IOrderInvoice | undefined): OrderInvoiceRecord | undefined {
  if (!invoice) return undefined;
  return {
    number: invoice.number,
    financialYear: invoice.financialYear,
    issueDate:
      invoice.issueDate instanceof Date
        ? invoice.issueDate.toISOString()
        : new Date(invoice.issueDate).toISOString(),
    placeOfSupply: invoice.placeOfSupply,
    supplyType: invoice.supplyType,
    seller: {
      legalName: invoice.seller.legalName,
      tradeName: invoice.seller.tradeName ?? '',
      constitution: invoice.seller.constitution ?? '',
      gstin: invoice.seller.gstin,
      registeredAddress: invoice.seller.registeredAddress ?? '',
      registeredState: invoice.seller.registeredState,
      registeredStateCode: invoice.seller.registeredStateCode,
    },
    customer: {
      name: invoice.customer.name,
      phone: invoice.customer.phone,
      email: invoice.customer.email,
      gstin: invoice.customer.gstin,
    },
    billingAddress: toOrderAddressRecord(invoice.billingAddress),
    shippingAddress: toOrderAddressRecord(invoice.shippingAddress),
    items: (invoice.items ?? []).map((item) => ({
      slug: item.slug,
      name: item.name,
      description: item.description ?? '',
      hsnCode: item.hsnCode ?? null,
      quantity: item.quantity,
      unitPricePaise: item.unitPricePaise,
      lineTotalPaise: item.lineTotalPaise,
      taxableValuePaise: item.taxableValuePaise,
      gstRatePercent: item.gstRatePercent,
      cgstPaise: item.cgstPaise,
      sgstPaise: item.sgstPaise,
      igstPaise: item.igstPaise,
      totalTaxPaise: item.totalTaxPaise,
    })),
    totals: {
      totalPaise: invoice.totals.totalPaise,
      taxableValuePaise: invoice.totals.taxableValuePaise,
      gstPaise: invoice.totals.gstPaise,
      cgstPaise: invoice.totals.cgstPaise,
      sgstPaise: invoice.totals.sgstPaise,
      igstPaise: invoice.totals.igstPaise,
      totalTaxPaise: invoice.totals.totalTaxPaise,
    },
    shippingIncluded: invoice.shippingIncluded,
  };
}

function toOrderAddressRecord(address: IOrderAddress): OrderAddressRecord {
  return {
    fullName: address.fullName,
    phone: address.phone,
    line1: address.line1,
    line2: address.line2,
    city: address.city,
    state: address.state,
    pincode: address.pincode,
  };
}

function toOrderPaymentRecord(payment: IOrderPayment | undefined): OrderPaymentRecord | undefined {
  if (!payment) return undefined;
  return {
    provider: payment.provider,
    providerPaymentId: payment.providerPaymentId,
    amountInPaise: payment.amountInPaise,
    currency: payment.currency,
    paidAt: payment.paidAt?.toISOString(),
  };
}

function toOrderReturnRecord(returnDoc: IOrderReturn | undefined): OrderReturnRecord | undefined {
  if (!returnDoc) return undefined;
  return {
    status: returnDoc.status,
    requestedAt: returnDoc.requestedAt?.toISOString() ?? '',
    adminNote: returnDoc.adminNote,
    decidedAt: returnDoc.decidedAt?.toISOString(),
  };
}

function toOrderRecord(doc: OrderDoc): OrderRecord {
  return {
    id: doc._id.toString(),
    number: doc.number,
    status: normalizeStatus(doc.status),
    items: (doc.items ?? []).map(toOrderItemRecord),
    subtotal: doc.subtotal,
    total: doc.total,
    createdAt: doc.createdAt?.toISOString() ?? '',
    deliveredAt: doc.deliveredAt?.toISOString(),
    address: toOrderAddressRecord(doc.address),
    payment: toOrderPaymentRecord(doc.payment),
    return: toOrderReturnRecord(doc.return),
    invoice: toOrderInvoiceRecord(doc.invoice),
  };
}

function customerIdToString(customerId: CustomerIdLike): string {
  if (customerId._id && typeof customerId._id.toString === 'function') {
    return customerId._id.toString();
  }
  if (typeof customerId.toString === 'function') {
    return customerId.toString();
  }
  return '';
}

function toAdminOrderRecord(doc: OrderDoc): AdminOrderRecord {
  return {
    ...toOrderRecord(doc),
    customerId: customerIdToString(doc.customerId),
    customerPhone: doc.customerPhone,
    customerName: doc.customerId?.name,
  };
}

function generateOrderNumber(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `SR-${y}${m}${d}-${suffix}`;
}

async function allocateInvoiceNumber(
  issueDate: Date,
): Promise<{ number: string; financialYear: string }> {
  const financialYear = getFinancialYearLabel(issueDate);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const counter = await InvoiceCounterModel.findOneAndUpdate(
        { _id: financialYear },
        { $inc: { sequence: 1 } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      ).exec();
      const sequence = counter?.sequence;
      if (!Number.isInteger(sequence) || sequence < 1) {
        throw new Error('Could not allocate invoice number.');
      }
      return { number: formatInvoiceNumber(financialYear, sequence), financialYear };
    } catch (error) {
      // A concurrent first upsert for a new financial year can collide on _id; retry.
      if ((error as { code?: number }).code === 11000 && attempt < 4) {
        continue;
      }
      throw error;
    }
  }
  throw new Error('Could not allocate invoice number.');
}

/** Create an order with a unique human number and FY invoice number, retrying order-number races. */
export async function createOrder(data: OrderData): Promise<OrderRecord> {
  await getMongoConnection();

  const invoiceIdentity = data.invoice
    ? await allocateInvoiceNumber(data.invoice.issueDate)
    : undefined;
  const invoiceDoc =
    data.invoice && invoiceIdentity
      ? { ...data.invoice, number: invoiceIdentity.number, financialYear: invoiceIdentity.financialYear }
      : undefined;

  let lastError: unknown;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const doc = await OrderModel.create({
        customerId: data.customerId,
        customerPhone: data.customerPhone,
        address: data.address,
        items: data.items,
        subtotal: data.subtotal,
        total: data.total,
        status: 'pending',
        payment: data.payment,
        ...(invoiceDoc ? { invoice: invoiceDoc } : {}),
        number: generateOrderNumber(),
      });
      return toOrderRecord(doc as unknown as OrderDoc);
    } catch (error) {
      lastError = error;
      // 11000 is MongoDB's duplicate-key code; regenerate the number and retry.
      if ((error as { code?: number }).code !== 11000) {
        throw error;
      }
    }
  }

  throw lastError;
}

export async function listOrdersByCustomer(customerId: string): Promise<OrderRecord[]> {
  await getMongoConnection();
  const docs = await OrderModel.find({ customerId }).sort({ createdAt: -1 }).exec();
  return docs.map((doc) => toOrderRecord(doc as unknown as OrderDoc));
}

export async function getOrderById(id: string): Promise<AdminOrderRecord | null> {
  await getMongoConnection();
  const doc = await OrderModel.findById(id).exec();
  return doc ? toAdminOrderRecord(doc as unknown as OrderDoc) : null;
}

export interface ListOrdersQuery {
  status?: OrderStatus;
  page?: number;
  limit?: number;
}

export interface PaginatedOrders {
  orders: AdminOrderRecord[];
  total: number;
  page: number;
  totalPages: number;
}

/** List orders, optionally filtered by status and paginated. */
export async function listAllOrders(query: ListOrdersQuery = {}): Promise<PaginatedOrders> {
  await getMongoConnection();

  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(100, Math.max(1, query.limit ?? 20));
  const filter = query.status ? { status: query.status } : {};

  const [docs, total] = await Promise.all([
    OrderModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('customerId', 'name phone')
      .exec(),
    OrderModel.countDocuments(filter).exec(),
  ]);

  return {
    orders: docs.map((doc) => toAdminOrderRecord(doc as unknown as OrderDoc)),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

/** Update an order's status; sets `deliveredAt` when the order is delivered. */
export async function updateOrderStatus(
  id: string,
  status: OrderStatus,
): Promise<AdminOrderRecord | null> {
  await getMongoConnection();
  const update: Record<string, unknown> = { status };
  if (status === 'delivered') {
    update.deliveredAt = new Date();
  }
  const doc = await OrderModel.findByIdAndUpdate(id, { $set: update }, { new: true }).exec();
  return doc ? toAdminOrderRecord(doc as unknown as OrderDoc) : null;
}

export interface OrderReturnData {
  status: ReturnStatus;
  requestedAt: string | Date;
  adminNote?: string;
  decidedAt?: string | Date;
}

/** Replace the order's return subdocument (create, decide, or progress a return). */
export async function setOrderReturn(
  id: string,
  returnDoc: OrderReturnData,
): Promise<AdminOrderRecord | null> {
  await getMongoConnection();
  const doc = await OrderModel.findByIdAndUpdate(
    id,
    { $set: { return: returnDoc } },
    { new: true },
  ).exec();
  return doc ? toAdminOrderRecord(doc as unknown as OrderDoc) : null;
}
