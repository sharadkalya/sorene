import { NextRequest, NextResponse } from 'next/server';
import { requireCustomerApi } from '@/backend/auth/requireCustomer';
import { jsonError } from '@/backend/http';
import { getCustomerInvoicePdf } from '@/backend/features/orders/orders.service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** GET /api/customer/orders/[id]/invoice - download the saved tax invoice PDF. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireCustomerApi();
  if (session instanceof NextResponse) {
    return session;
  }

  try {
    const { id } = await params;
    const invoice = await getCustomerInvoicePdf(session.customerId, id);
    return new NextResponse(new Uint8Array(invoice.buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${invoice.filename}"`,
        'Content-Length': String(invoice.buffer.length),
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
