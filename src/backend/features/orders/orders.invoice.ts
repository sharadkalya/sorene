import { AppError } from '@/backend/errors';
import {
  isValidGstRatePercent,
  isValidHsnCode,
} from '@/common/gst/gst-material-mappings';
import { calculateInclusiveGstLines, resolveSupplyType } from '@/common/pricing';
import type {
  InvoiceItemRecord,
  InvoiceSellerRecord,
  InvoiceTotalsRecord,
  OrderAddressRecord,
  OrderInvoiceRecord,
  InvoiceSupplyType,
} from './orders.types';

export interface InvoiceCustomerInput {
  name: string;
  phone: string;
  email?: string;
  gstin?: string;
}

export interface InvoiceItemInput {
  slug: string;
  name: string;
  description?: string;
  price: number;
  hsnCode?: string | null;
  gstRatePercent?: number | null;
  quantity: number;
  lineTotal: number;
}

export interface GstClassificationInput {
  name: string;
  hsnCode?: string | null;
  gstRatePercent?: number | null;
}

export interface ValidGstClassification {
  hsnCode: string;
  gstRatePercent: number;
}

/**
 * Return normalized HSN/GST values for a taxable line item, refusing to fall
 * back to a default rate when classification is missing or malformed.
 */
export function resolveValidGstClassification(
  item: GstClassificationInput,
): ValidGstClassification {
  const hsnCode = item.hsnCode?.trim();
  if (!isValidHsnCode(hsnCode)) {
    throw new AppError(
      'VALIDATION_ERROR',
      `Product "${item.name}" requires a valid HSN code before a tax invoice can be generated.`,
    );
  }
  const gstRatePercent = item.gstRatePercent;
  if (!isValidGstRatePercent(gstRatePercent)) {
    throw new AppError(
      'VALIDATION_ERROR',
      `Product "${item.name}" requires a valid GST rate before a tax invoice can be generated.`,
    );
  }
  return { hsnCode, gstRatePercent };
}

export type OrderInvoiceDraft = Omit<OrderInvoiceRecord, 'number' | 'financialYear' | 'issueDate'> & {
  issueDate: Date;
};

export interface BuildOrderInvoiceInput {
  issueDate: Date;
  seller: InvoiceSellerRecord;
  customer: InvoiceCustomerInput;
  address: OrderAddressRecord;
  items: InvoiceItemInput[];
}

const IST_OFFSET_MS = 330 * 60 * 1000;

export function getFinancialYearLabel(date: Date): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const year = ist.getUTCFullYear();
  const month = ist.getUTCMonth() + 1;
  const startYear = month >= 4 ? year : year - 1;
  const endYear = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endYear}`;
}

export function formatInvoiceNumber(financialYear: string, sequence: number): string {
  return `SRV/${financialYear}/${String(sequence).padStart(4, '0')}`;
}

export function buildOrderInvoiceSnapshot(input: BuildOrderInvoiceInput): OrderInvoiceDraft {
  const placeOfSupply = input.address.state.trim();
  const supplyType: InvoiceSupplyType = resolveSupplyType(
    input.seller.registeredState,
    input.seller.registeredStateCode,
    placeOfSupply,
  );
  const classifications = input.items.map(resolveValidGstClassification);
  const { lines, totals } = calculateInclusiveGstLines(
    input.items.map((item, index) => ({
      totalPrice: item.lineTotal,
      gstRatePercent: classifications[index].gstRatePercent,
    })),
    { supplyType },
  );

  const items: InvoiceItemRecord[] = input.items.map((item, index) => {
    const tax = lines[index];
    return {
      slug: item.slug,
      name: item.name,
      description: item.description?.trim() ?? '',
      hsnCode: classifications[index].hsnCode,
      quantity: item.quantity,
      unitPricePaise: Math.round(item.price * 100),
      lineTotalPaise: tax.totalPaise,
      taxableValuePaise: tax.taxablePaise,
      gstRatePercent: tax.gstRatePercent,
      cgstPaise: tax.cgstPaise,
      sgstPaise: tax.sgstPaise,
      igstPaise: tax.igstPaise,
      totalTaxPaise: tax.gstPaise,
    };
  });

  const invoiceTotals: InvoiceTotalsRecord = { ...totals };
  const address: OrderAddressRecord = { ...input.address };
  const customerGstin = input.customer.gstin?.trim().toUpperCase() || undefined;

  return {
    issueDate: input.issueDate,
    placeOfSupply,
    supplyType,
    seller: { ...input.seller },
    customer: {
      name: input.customer.name.trim() || address.fullName,
      phone: input.customer.phone.trim() || address.phone,
      email: input.customer.email?.trim() || undefined,
      gstin: customerGstin,
    },
    billingAddress: address,
    shippingAddress: { ...input.address },
    items,
    totals: invoiceTotals,
    shippingIncluded: true,
  };
}
