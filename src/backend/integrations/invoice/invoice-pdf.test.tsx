import { isValidElement, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import type { OrderInvoiceRecord } from '@/backend/features/orders/orders.types';
import { InvoiceDocument, renderInvoicePdf } from './invoice-pdf';

const address = {
  fullName: 'Jane Doe',
  phone: '+919876543210',
  line1: '12 Palm Road',
  line2: 'Apt 4',
  city: 'Mumbai',
  state: 'Maharashtra',
  pincode: '400001',
};

const intraInvoice: OrderInvoiceRecord = {
  number: 'SRV/2026-27/0001',
  financialYear: '2026-27',
  issueDate: '2026-05-01T10:00:00.000Z',
  placeOfSupply: 'Maharashtra',
  supplyType: 'intra_state',
  seller: {
    legalName: 'PRIYANKA VISHWAKARMA',
    tradeName: 'SORVENE',
    constitution: 'Proprietorship',
    gstin: '27AYNPV5084E1ZU',
    registeredAddress:
      'Floor 1203, 57 Midtown, Shankar Kalate Nagar Road, Wakad, Pimpri Chinchwad, Pune, Maharashtra, 411057, India',
    registeredState: 'Maharashtra',
    registeredStateCode: '27',
  },
  customer: {
    name: 'Jane Doe',
    phone: '+919876543210',
    email: 'jane@example.com',
    gstin: '27ABCDEFGHIJK1Z5',
  },
  billingAddress: address,
  shippingAddress: { ...address, city: 'Pune', pincode: '411001' },
  items: [
    {
      slug: 'the-arch-bag',
      name: 'The Arch Bag',
      description: 'A structured handbag.',
      hsnCode: '42022110',
      quantity: 2,
      unitPricePaise: 59000,
      lineTotalPaise: 118000,
      taxableValuePaise: 100000,
      gstRatePercent: 18,
      cgstPaise: 9000,
      sgstPaise: 9000,
      igstPaise: 0,
      totalTaxPaise: 18000,
    },
  ],
  totals: {
    totalPaise: 118000,
    taxableValuePaise: 100000,
    gstPaise: 18000,
    cgstPaise: 9000,
    sgstPaise: 9000,
    igstPaise: 0,
    totalTaxPaise: 18000,
  },
  shippingIncluded: true,
};

function collectText(node: ReactNode): string[] {
  if (node === null || node === undefined || typeof node === 'boolean') return [];
  if (typeof node === 'string' || typeof node === 'number') return [String(node)];
  if (Array.isArray(node)) return node.flatMap(collectText);
  if (!isValidElement(node)) return [];
  const props = node.props as { children?: ReactNode };
  const type = node.type as { name?: string } | string;
  if (typeof type === 'function') {
    const name = (type as { name?: string }).name;
    if (name === 'PartyBlock' || name === 'TableHeader' || name === 'ItemRow') {
      return collectText((type as (input: unknown) => ReactNode)(node.props));
    }
  }
  return collectText(props.children);
}

function invoiceText(invoice: OrderInvoiceRecord): string {
  return collectText(InvoiceDocument({ invoice })).join(' ');
}

describe('InvoiceDocument', () => {
  it('includes all required intra-state tax invoice content', () => {
    const text = invoiceText(intraInvoice);

    expect(text).toContain('SORVENE');
    expect(text).toContain('Legal name: PRIYANKA VISHWAKARMA');
    expect(text).toContain('Trade name: SORVENE');
    expect(text).toContain('Constitution: Proprietorship');
    expect(text).toContain('Tax Invoice');
    expect(text).toContain('SRV/2026-27/0001');
    expect(text).toContain('01 May 2026');
    expect(text).toContain('27AYNPV5084E1ZU');
    expect(text).toContain(
      'Registered address: Floor 1203, 57 Midtown, Shankar Kalate Nagar Road, Wakad, Pimpri Chinchwad, Pune, Maharashtra, 411057, India',
    );
    expect(text).toContain('Maharashtra');
    expect(text).toContain('Jane Doe');
    expect(text).toContain('+919876543210');
    expect(text).toContain('jane@example.com');
    expect(text).toContain('27ABCDEFGHIJK1Z5');
    expect(text).toContain('12 Palm Road');
    expect(text).toContain('Pune');
    expect(text).toContain('The Arch Bag');
    expect(text).toContain('A structured handbag.');
    expect(text).toContain('42022110');
    expect(text).toContain('18%');
    expect(text).toContain('CGST');
    expect(text).toContain('SGST');
    expect(text).toContain('Total tax');
    expect(text).toContain('Total payable');
    expect(text).toContain('INR 1,180.00');
    expect(text).toContain('Shipping charges: Included in price');
  });

  it('shows IGST for inter-state invoices', () => {
    const text = invoiceText({
      ...intraInvoice,
      placeOfSupply: 'Karnataka',
      supplyType: 'inter_state',
      billingAddress: { ...address, city: 'Bengaluru', state: 'Karnataka', pincode: '560001' },
      shippingAddress: { ...address, city: 'Bengaluru', state: 'Karnataka', pincode: '560001' },
      items: [
        {
          ...intraInvoice.items[0],
          cgstPaise: 0,
          sgstPaise: 0,
          igstPaise: 18000,
        },
      ],
      totals: {
        ...intraInvoice.totals,
        cgstPaise: 0,
        sgstPaise: 0,
        igstPaise: 18000,
      },
    });

    expect(text).toContain('Inter-state (IGST)');
    expect(text).toContain('IGST');
    expect(text).not.toContain('CGST');
    expect(text).not.toContain('SGST');
  });

  it('renders a real PDF buffer from the saved snapshot', async () => {
    const buffer = await renderInvoicePdf(intraInvoice);
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.subarray(0, 5).toString()).toBe('%PDF-');
    expect(buffer.length).toBeGreaterThan(1000);
  });
});
