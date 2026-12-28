import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { jsonError } from '@/backend/http';
import { confirmImageUploads } from '@/backend/features/media/media.service';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/media/confirm
 * Admin-only. Checks the uploaded objects in R2 (size and content type) and
 * returns their public URLs for persistence.
 */
export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const body = await request.json().catch(() => null);
    const files = await confirmImageUploads(body);
    return NextResponse.json({ success: true, files });
  } catch (error) {
    return jsonError(error);
  }
}
