import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { jsonError } from '@/backend/http';
import { cleanupOrphanedImages } from '@/backend/features/maintenance/maintenance.service';

export const dynamic = 'force-dynamic';

/** POST /api/admin/maintenance/cleanup-images - delete unreferenced R2 images. */
export async function POST() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const result = await cleanupOrphanedImages();
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    return jsonError(error);
  }
}
