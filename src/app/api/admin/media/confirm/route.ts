import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { jsonError } from '@/backend/http';
import { confirmImageUploads } from '@/backend/features/media/media.service';
import { scheduleMediaImageProcessing } from '@/backend/features/media/media.processing';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * POST /api/admin/media/confirm
 * Admin-only. Checks the uploaded objects in R2 (size and content type),
 * registers image records, and schedules variant processing after responding.
 */
export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const body = await request.json().catch(() => null);
    const files = await confirmImageUploads(body);
    scheduleMediaImageProcessing(files.map((file) => file.originalKey));
    return NextResponse.json({ success: true, files });
  } catch (error) {
    return jsonError(error);
  }
}
