import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { jsonError } from '@/backend/http';
import { getAdminInvoicePdf } from '@/backend/features/orders/orders.service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** GET /api/admin/orders/[id]/invoice - admin download of the saved tax invoice PDF. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminApi();
  if (denied) {
    return denied;
  }

  try {
    const { id } = await params;
    const invoice = await getAdminInvoicePdf(id);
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
