import { describe, expect, it } from 'vitest';
import {
  calculateInclusiveGst,
  calculateInclusiveGstLines,
  extractInclusiveGst,
  GST_INCLUSIVE_DIVISOR,
  isIntraStateSupply,
  isValidGstin,
  resolveGstRatePercent,
  resolveSupplyType,
} from './pricing';

describe('extractInclusiveGst', () => {
  it('extracts 18% GST from a ₹7,000 inclusive price', () => {
    expect(extractInclusiveGst(7000)).toEqual({
      totalPaise: 700000,
      taxablePaise: 593220,
      gstPaise: 106780,
    });
  });

  it('keeps taxable value and GST equal to the total in paise', () => {
    for (const price of [0, 1, 99.99, 100, 499.5, 2400, 7000, 12345.67]) {
      const breakdown = extractInclusiveGst(price);
      expect(breakdown.taxablePaise + breakdown.gstPaise).toBe(breakdown.totalPaise);
      expect(breakdown.taxablePaise).toBe(Math.round((price * 100) / GST_INCLUSIVE_DIVISOR));
    }
  });

  it('extracts product-specific inclusive rates without changing the payable price', () => {
    expect(extractInclusiveGst(1180, 18)).toEqual({
      totalPaise: 118000,
      taxablePaise: 100000,
      gstPaise: 18000,
    });
    expect(extractInclusiveGst(1120, 12)).toEqual({
      totalPaise: 112000,
      taxablePaise: 100000,
      gstPaise: 12000,
    });
    expect(extractInclusiveGst(1050, 5)).toEqual({
      totalPaise: 105000,
      taxablePaise: 100000,
      gstPaise: 5000,
    });
    expect(extractInclusiveGst(500, 0)).toEqual({
      totalPaise: 50000,
      taxablePaise: 50000,
      gstPaise: 0,
    });
  });

  it('rounds taxable value to the nearest paisa and preserves the total', () => {
    const breakdown = extractInclusiveGst(100, 18);
    expect(breakdown).toEqual({ totalPaise: 10000, taxablePaise: 8475, gstPaise: 1525 });
  });
});

describe('resolveGstRatePercent', () => {
  it('uses the explicit product rate including zero', () => {
    expect(resolveGstRatePercent(12)).toBe(12);
    expect(resolveGstRatePercent(0)).toBe(0);
  });

  it('keeps the legacy 18% rate for products without a configured rate', () => {
    expect(resolveGstRatePercent(undefined)).toBe(18);
    expect(resolveGstRatePercent(null)).toBe(18);
  });
});

describe('supply type', () => {
  it('treats Maharashtra as intra-state by state name or code', () => {
    expect(resolveSupplyType('Maharashtra', '27', 'Maharashtra')).toBe('intra_state');
    expect(resolveSupplyType('Maharashtra', '27', ' maharashtra ')).toBe('intra_state');
    expect(resolveSupplyType('Maharashtra', '27', '27')).toBe('intra_state');
    expect(isIntraStateSupply('Maharashtra', '27', 'Maharashtra')).toBe(true);
  });

  it('treats another state as inter-state', () => {
    expect(resolveSupplyType('Maharashtra', '27', 'Karnataka')).toBe('inter_state');
    expect(resolveSupplyType('Maharashtra', '27', '')).toBe('inter_state');
  });
});

describe('calculateInclusiveGst', () => {
  it('splits intra-state GST into CGST and SGST', () => {
    expect(calculateInclusiveGst(1180, { gstRatePercent: 18, supplyType: 'intra_state' })).toEqual({
      totalPaise: 118000,
      taxablePaise: 100000,
      gstPaise: 18000,
      gstRatePercent: 18,
      supplyType: 'intra_state',
      cgstPaise: 9000,
      sgstPaise: 9000,
      igstPaise: 0,
    });
  });

  it('charges IGST for inter-state supplies', () => {
    expect(calculateInclusiveGst(1120, { gstRatePercent: 12, supplyType: 'inter_state' })).toEqual({
      totalPaise: 112000,
      taxablePaise: 100000,
      gstPaise: 12000,
      gstRatePercent: 12,
      supplyType: 'inter_state',
      cgstPaise: 0,
      sgstPaise: 0,
      igstPaise: 12000,
    });
  });

  it('preserves the paise total when CGST and SGST split an odd amount', () => {
    const result = calculateInclusiveGst(100, { gstRatePercent: 18, supplyType: 'intra_state' });
    expect(result.cgstPaise + result.sgstPaise).toBe(result.gstPaise);
    expect(result.cgstPaise).toBe(763);
    expect(result.sgstPaise).toBe(762);
  });
});

describe('calculateInclusiveGstLines', () => {
  const lines = [
    { totalPrice: 1180, gstRatePercent: 18 },
    { totalPrice: 1050, gstRatePercent: 5 },
  ];

  it('aggregates mixed product rates for intra-state orders', () => {
    const { lines: breakdowns, totals } = calculateInclusiveGstLines(lines, {
      supplyType: 'intra_state',
    });
    expect(breakdowns.map((line) => line.gstRatePercent)).toEqual([18, 5]);
    expect(totals).toEqual({
      totalPaise: 223000,
      taxableValuePaise: 200000,
      gstPaise: 23000,
      cgstPaise: 11500,
      sgstPaise: 11500,
      igstPaise: 0,
      totalTaxPaise: 23000,
    });
  });

  it('aggregates mixed product rates for inter-state orders', () => {
    const { totals } = calculateInclusiveGstLines(lines, { supplyType: 'inter_state' });
    expect(totals).toEqual({
      totalPaise: 223000,
      taxableValuePaise: 200000,
      gstPaise: 23000,
      cgstPaise: 0,
      sgstPaise: 0,
      igstPaise: 23000,
      totalTaxPaise: 23000,
    });
  });
});

describe('GSTIN validation', () => {
  it('accepts the configured seller GSTIN and rejects malformed values', () => {
    expect(isValidGstin('27AYNPV5084E1ZU')).toBe(true);
    expect(isValidGstin('27AYNPV5084E1Z')).toBe(false);
    expect(isValidGstin('invalid')).toBe(false);
  });
});
