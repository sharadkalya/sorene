import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { jsonError } from '@/backend/http';
import { presignImageUploads } from '@/backend/features/media/media.service';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/media/presign
 * Admin-only. Validates declared image metadata and returns short-lived R2
 * presigned PUT URLs so the browser can upload directly to the bucket.
 */
export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const body = await request.json().catch(() => null);
    const files = await presignImageUploads(body);
    return NextResponse.json({ success: true, files });
  } catch (error) {
    return jsonError(error);
  }
}
