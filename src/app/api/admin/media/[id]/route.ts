import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { jsonError } from '@/backend/http';
import { getMediaImageAssetById } from '@/backend/features/media/media.service';

export const dynamic = 'force-dynamic';

/** GET /api/admin/media/[id] - admin-only image asset status and variants. */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const image = await getMediaImageAssetById(id);
    return NextResponse.json({ success: true, image });
  } catch (error) {
    return jsonError(error);
  }
}
