import { describe, expect, it } from 'vitest';
import {
  buildOrderInvoiceSnapshot,
  formatInvoiceNumber,
  getFinancialYearLabel,
} from './orders.invoice';

const seller = {
  legalName: 'PRIYANKA VISHWAKARMA',
  tradeName: 'SORVENE',
  constitution: 'Proprietorship',
  gstin: '27AYNPV5084E1ZU',
  registeredAddress:
    'Floor 1203, 57 Midtown, Shankar Kalate Nagar Road, Wakad, Pimpri Chinchwad, Pune, Maharashtra, 411057, India',
  registeredState: 'Maharashtra',
  registeredStateCode: '27',
};

const address = {
  fullName: 'Jane Doe',
  phone: '+919876543210',
  line1: '12 Palm Road',
  line2: 'Apt 4',
  city: 'Mumbai',
  state: 'Maharashtra',
  pincode: '400001',
};

const items = [
  {
    slug: 'the-arch-bag',
    name: 'The Arch Bag',
    description: 'A structured handbag.',
    price: 1180,
    hsnCode: '42022110',
    gstRatePercent: 18,
    quantity: 1,
    lineTotal: 1180,
  },
  {
    slug: 'silk-scarf',
    name: 'Silk Scarf',
    description: '',
    price: 525,
    hsnCode: '42022220',
    gstRatePercent: 5,
    quantity: 2,
    lineTotal: 1050,
  },
];

describe('financial year and invoice number', () => {
  it('uses the Indian financial year (April to March) in IST', () => {
    expect(getFinancialYearLabel(new Date('2026-04-01T00:00:00.000+05:30'))).toBe('2026-27');
    expect(getFinancialYearLabel(new Date('2026-03-31T23:59:59.000+05:30'))).toBe('2025-26');
    expect(getFinancialYearLabel(new Date('2026-03-31T18:30:00.000Z'))).toBe('2026-27');
    expect(getFinancialYearLabel(new Date('2027-01-15T12:00:00.000+05:30'))).toBe('2026-27');
  });

  it('formats consecutive numbers with padding', () => {
    expect(formatInvoiceNumber('2026-27', 1)).toBe('SRV/2026-27/0001');
    expect(formatInvoiceNumber('2026-27', 42)).toBe('SRV/2026-27/0042');
  });
});

describe('buildOrderInvoiceSnapshot', () => {
  it('builds an intra-state snapshot with CGST and SGST for mixed product rates', () => {
    const snapshot = buildOrderInvoiceSnapshot({
      issueDate: new Date('2026-05-01T10:00:00.000Z'),
      seller,
      customer: {
        name: 'Jane Doe',
        phone: '+919876543210',
        email: 'jane@example.com',
        gstin: '27abcdefghijk1z5',
      },
      address,
      items,
    });

    expect(snapshot.supplyType).toBe('intra_state');
    expect(snapshot.placeOfSupply).toBe('Maharashtra');
    expect(snapshot.seller).toEqual(seller);
    expect(snapshot.customer).toEqual({
      name: 'Jane Doe',
      phone: '+919876543210',
      email: 'jane@example.com',
      gstin: '27ABCDEFGHIJK1Z5',
    });
    expect(snapshot.billingAddress).toEqual(address);
    expect(snapshot.shippingAddress).toEqual(address);
    expect(snapshot.shippingIncluded).toBe(true);
    expect(snapshot.items).toEqual([
      {
        slug: 'the-arch-bag',
        name: 'The Arch Bag',
        description: 'A structured handbag.',
        hsnCode: '42022110',
        quantity: 1,
        unitPricePaise: 118000,
        lineTotalPaise: 118000,
        taxableValuePaise: 100000,
        gstRatePercent: 18,
        cgstPaise: 9000,
        sgstPaise: 9000,
        igstPaise: 0,
        totalTaxPaise: 18000,
      },
      {
        slug: 'silk-scarf',
        name: 'Silk Scarf',
        description: '',
        hsnCode: '42022220',
        quantity: 2,
        unitPricePaise: 52500,
        lineTotalPaise: 105000,
        taxableValuePaise: 100000,
        gstRatePercent: 5,
        cgstPaise: 2500,
        sgstPaise: 2500,
        igstPaise: 0,
        totalTaxPaise: 5000,
      },
    ]);
    expect(snapshot.totals).toEqual({
      totalPaise: 223000,
      taxableValuePaise: 200000,
      gstPaise: 23000,
      cgstPaise: 11500,
      sgstPaise: 11500,
      igstPaise: 0,
      totalTaxPaise: 23000,
    });
  });

  it('builds an inter-state snapshot with IGST using the shipping state', () => {
    const snapshot = buildOrderInvoiceSnapshot({
      issueDate: new Date('2026-05-01T10:00:00.000Z'),
      seller,
      customer: { name: '', phone: '' },
      address: { ...address, state: 'Karnataka', city: 'Bengaluru', pincode: '560001' },
      items: [items[0]],
    });

    expect(snapshot.supplyType).toBe('inter_state');
    expect(snapshot.placeOfSupply).toBe('Karnataka');
    expect(snapshot.customer.name).toBe('Jane Doe');
    expect(snapshot.customer.phone).toBe('+919876543210');
    expect(snapshot.items[0]).toMatchObject({
      cgstPaise: 0,
      sgstPaise: 0,
      igstPaise: 18000,
      totalTaxPaise: 18000,
    });
    expect(snapshot.totals).toMatchObject({
      totalPaise: 118000,
      taxableValuePaise: 100000,
      cgstPaise: 0,
      sgstPaise: 0,
      igstPaise: 18000,
      totalTaxPaise: 18000,
    });
  });

  it('refuses to build an invoice when an item has no valid HSN code', () => {
    expect(() =>
      buildOrderInvoiceSnapshot({
        issueDate: new Date('2026-05-01T10:00:00.000Z'),
        seller,
        customer: { name: 'Jane Doe', phone: '+919876543210' },
        address,
        items: [{ ...items[0], hsnCode: null }],
      }),
    ).toThrow(/requires a valid HSN code/);

    expect(() =>
      buildOrderInvoiceSnapshot({
        issueDate: new Date('2026-05-01T10:00:00.000Z'),
        seller,
        customer: { name: 'Jane Doe', phone: '+919876543210' },
        address,
        items: [{ ...items[0], hsnCode: '123' }],
      }),
    ).toThrow(/requires a valid HSN code/);
  });

  it('refuses to build an invoice when an item has no valid GST rate', () => {
    expect(() =>
      buildOrderInvoiceSnapshot({
        issueDate: new Date('2026-05-01T10:00:00.000Z'),
        seller,
        customer: { name: 'Jane Doe', phone: '+919876543210' },
        address,
        items: [{ ...items[0], gstRatePercent: null }],
      }),
    ).toThrow(/requires a valid GST rate/);

    expect(() =>
      buildOrderInvoiceSnapshot({
        issueDate: new Date('2026-05-01T10:00:00.000Z'),
        seller,
        customer: { name: 'Jane Doe', phone: '+919876543210' },
        address,
        items: [{ ...items[0], gstRatePercent: 101 }],
      }),
    ).toThrow(/requires a valid GST rate/);
  });
});
