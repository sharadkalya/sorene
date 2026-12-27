import { NextRequest, NextResponse } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/auth/requireCustomer', () => ({
  requireCustomerApi: vi.fn(),
}));

vi.mock('@/backend/features/orders/orders.service', () => ({
  getCustomerInvoicePdf: vi.fn(),
}));

import { requireCustomerApi } from '@/backend/auth/requireCustomer';
import { AppError } from '@/backend/errors';
import { getCustomerInvoicePdf } from '@/backend/features/orders/orders.service';
import { GET } from './route';

const requireCustomerMock = vi.mocked(requireCustomerApi);
const getInvoiceMock = vi.mocked(getCustomerInvoicePdf);

const params = { params: Promise.resolve({ id: 'o1' }) };

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  requireCustomerMock.mockResolvedValue({ customerId: 'c1', phone: '+919876543210' });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GET /api/customer/orders/[id]/invoice', () => {
  it('returns the PDF for the authenticated customer order', async () => {
    const pdf = Buffer.from('%PDF-1.4 invoice');
    getInvoiceMock.mockResolvedValue({
      buffer: pdf,
      filename: 'invoice-SRV-2026-27-0001.pdf',
      invoiceNumber: 'SRV/2026-27/0001',
    });

    const response = await GET(
      new NextRequest('http://localhost/api/customer/orders/o1/invoice'),
      params,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(response.headers.get('content-disposition')).toBe(
      'attachment; filename="invoice-SRV-2026-27-0001.pdf"',
    );
    expect(Buffer.from(await response.arrayBuffer()).toString()).toBe('%PDF-1.4 invoice');
    expect(getInvoiceMock).toHaveBeenCalledWith('c1', 'o1');
  });

  it('denies unauthenticated requests without rendering an invoice', async () => {
    requireCustomerMock.mockResolvedValue(
      NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED' } }, { status: 401 }),
    );

    const response = await GET(
      new NextRequest('http://localhost/api/customer/orders/o1/invoice'),
      params,
    );

    expect(response.status).toBe(401);
    expect(getInvoiceMock).not.toHaveBeenCalled();
  });

  it('returns 404 for another customer order or missing invoice', async () => {
    getInvoiceMock.mockRejectedValue(new AppError('NOT_FOUND', 'Order not found.'));

    const response = await GET(
      new NextRequest('http://localhost/api/customer/orders/o2/invoice'),
      params,
    );
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error.code).toBe('NOT_FOUND');
  });
});
