export const DEFAULT_GST_RATE_PERCENT = 18;
export const GST_RATE_PERCENT = DEFAULT_GST_RATE_PERCENT;
export const GST_INCLUSIVE_DIVISOR = 1 + DEFAULT_GST_RATE_PERCENT / 100;
export const INCLUSIVE_PRICE_NOTE = 'Prices include applicable GST and shipping.';
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export type SupplyType = 'intra_state' | 'inter_state';

export interface GstBreakdown {
  totalPaise: number;
  taxablePaise: number;
  gstPaise: number;
}

export interface GstTaxBreakdown extends GstBreakdown {
  gstRatePercent: number;
  supplyType: SupplyType;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
}

export interface GstLineInput {
  totalPrice: number;
  gstRatePercent?: number | null;
}

export type GstLineTaxBreakdown = GstTaxBreakdown;

export interface GstTotals {
  totalPaise: number;
  taxableValuePaise: number;
  gstPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalTaxPaise: number;
}

export function normalizeGstin(value: string): string {
  return value.trim().toUpperCase();
}

export function isValidGstin(value: string): boolean {
  return GSTIN_REGEX.test(normalizeGstin(value));
}

/** Legacy products without an explicit rate keep the existing 18% inclusive pricing. */
export function resolveGstRatePercent(gstRatePercent?: number | null): number {
  return typeof gstRatePercent === 'number' && Number.isFinite(gstRatePercent) && gstRatePercent >= 0
    ? gstRatePercent
    : DEFAULT_GST_RATE_PERCENT;
}

/** Extract GST from a final price that is inclusive of GST and shipping. */
export function extractInclusiveGst(finalPrice: number, gstRatePercent?: number | null): GstBreakdown {
  const rate = resolveGstRatePercent(gstRatePercent);
  const totalPaise = Math.round(finalPrice * 100);
  const taxablePaise = Math.round(totalPaise / (1 + rate / 100));
  return {
    totalPaise,
    taxablePaise,
    gstPaise: totalPaise - taxablePaise,
  };
}

export function normalizeStateName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function resolveSupplyType(
  sellerState: string,
  sellerStateCode: string,
  placeOfSupply: string,
): SupplyType {
  const supply = normalizeStateName(placeOfSupply);
  if (!supply) return 'inter_state';
  const matchesName = supply === normalizeStateName(sellerState);
  const matchesCode = supply === sellerStateCode.trim();
  return matchesName || matchesCode ? 'intra_state' : 'inter_state';
}

export function isIntraStateSupply(
  sellerState: string,
  sellerStateCode: string,
  placeOfSupply: string,
): boolean {
  return resolveSupplyType(sellerState, sellerStateCode, placeOfSupply) === 'intra_state';
}

export function calculateInclusiveGst(
  finalPrice: number,
  options: { gstRatePercent?: number | null; supplyType: SupplyType },
): GstTaxBreakdown {
  const gstRatePercent = resolveGstRatePercent(options.gstRatePercent);
  const base = extractInclusiveGst(finalPrice, gstRatePercent);
  if (options.supplyType === 'inter_state') {
    return {
      ...base,
      gstRatePercent,
      supplyType: options.supplyType,
      cgstPaise: 0,
      sgstPaise: 0,
      igstPaise: base.gstPaise,
    };
  }
  const cgstPaise = Math.round(base.gstPaise / 2);
  return {
    ...base,
    gstRatePercent,
    supplyType: options.supplyType,
    cgstPaise,
    sgstPaise: base.gstPaise - cgstPaise,
    igstPaise: 0,
  };
}

export function calculateInclusiveGstLines(
  lines: GstLineInput[],
  options: { supplyType: SupplyType },
): { lines: GstLineTaxBreakdown[]; totals: GstTotals } {
  const breakdowns = lines.map((line) =>
    calculateInclusiveGst(line.totalPrice, {
      gstRatePercent: line.gstRatePercent,
      supplyType: options.supplyType,
    }),
  );
  const totals = breakdowns.reduce<GstTotals>(
    (sum, line) => ({
      totalPaise: sum.totalPaise + line.totalPaise,
      taxableValuePaise: sum.taxableValuePaise + line.taxablePaise,
      gstPaise: sum.gstPaise + line.gstPaise,
      cgstPaise: sum.cgstPaise + line.cgstPaise,
      sgstPaise: sum.sgstPaise + line.sgstPaise,
      igstPaise: sum.igstPaise + line.igstPaise,
      totalTaxPaise: sum.totalTaxPaise + line.gstPaise,
    }),
    {
      totalPaise: 0,
      taxableValuePaise: 0,
      gstPaise: 0,
      cgstPaise: 0,
      sgstPaise: 0,
      igstPaise: 0,
      totalTaxPaise: 0,
    },
  );
  return { lines: breakdowns, totals };
}
