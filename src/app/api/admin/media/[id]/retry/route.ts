import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { jsonError } from '@/backend/http';
import { retryMediaImageProcessing } from '@/backend/features/media/media.service';
import { scheduleMediaImageProcessing } from '@/backend/features/media/media.processing';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** POST /api/admin/media/[id]/retry - admin-only retry for failed processing. */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const image = await retryMediaImageProcessing(id);
    scheduleMediaImageProcessing([image.originalKey]);
    return NextResponse.json({ success: true, image });
  } catch (error) {
    return jsonError(error);
  }
}
