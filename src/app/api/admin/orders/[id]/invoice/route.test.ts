import { NextRequest, NextResponse } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/auth/requireAdmin', () => ({
  requireAdminApi: vi.fn(),
}));

vi.mock('@/backend/features/orders/orders.service', () => ({
  getAdminInvoicePdf: vi.fn(),
}));

import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { AppError } from '@/backend/errors';
import { getAdminInvoicePdf } from '@/backend/features/orders/orders.service';
import { GET } from './route';

const requireAdminMock = vi.mocked(requireAdminApi);
const getInvoiceMock = vi.mocked(getAdminInvoicePdf);

const params = { params: Promise.resolve({ id: 'o1' }) };

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  requireAdminMock.mockResolvedValue(null);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GET /api/admin/orders/[id]/invoice', () => {
  it('returns the PDF for an authenticated admin', async () => {
    const pdf = Buffer.from('%PDF-1.4 admin invoice');
    getInvoiceMock.mockResolvedValue({
      buffer: pdf,
      filename: 'invoice-SRV-2026-27-0002.pdf',
      invoiceNumber: 'SRV/2026-27/0002',
    });

    const response = await GET(
      new NextRequest('http://localhost/api/admin/orders/o1/invoice'),
      params,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(response.headers.get('content-disposition')).toBe(
      'attachment; filename="invoice-SRV-2026-27-0002.pdf"',
    );
    expect(Buffer.from(await response.arrayBuffer()).toString()).toBe('%PDF-1.4 admin invoice');
    expect(getInvoiceMock).toHaveBeenCalledWith('o1');
  });

  it('denies unauthenticated admin requests', async () => {
    requireAdminMock.mockResolvedValue(
      NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED' } }, { status: 401 }),
    );

    const response = await GET(
      new NextRequest('http://localhost/api/admin/orders/o1/invoice'),
      params,
    );

    expect(response.status).toBe(401);
    expect(getInvoiceMock).not.toHaveBeenCalled();
  });

  it('returns 404 when the order or invoice is missing', async () => {
    getInvoiceMock.mockRejectedValue(
      new AppError('NOT_FOUND', 'Tax invoice is not available for this order.'),
    );

    const response = await GET(
      new NextRequest('http://localhost/api/admin/orders/o1/invoice'),
      params,
    );
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error.code).toBe('NOT_FOUND');
  });
});
