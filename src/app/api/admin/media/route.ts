import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { AppError } from '@/backend/errors';
import { jsonError } from '@/backend/http';
import { MAX_IMAGE_UPLOAD_FILES } from '@/common/media';
import { uploadCatalogImageBuffer } from '@/backend/features/media/media.service';
import { scheduleMediaImageProcessing } from '@/backend/features/media/media.processing';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function isFile(value: unknown): value is File {
  return typeof value === 'object' && value !== null && 'arrayBuffer' in value && 'name' in value;
}

/**
 * POST /api/admin/media
 * Admin-only multi-image upload fallback to R2. Accepts multipart form data
 * with a `files` (or single `file`) field and registers images for processing.
 */
export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const formData = await request.formData();
    const files = formData.getAll('files').filter(isFile);

    if (files.length === 0) {
      const single = formData.get('file');
      if (isFile(single)) files.push(single);
    }

    if (files.length === 0) {
      throw new AppError('VALIDATION_ERROR', 'No files were provided.');
    }
    if (files.length > MAX_IMAGE_UPLOAD_FILES) {
      throw new AppError(
        'VALIDATION_ERROR',
        `You can upload at most ${MAX_IMAGE_UPLOAD_FILES} images at once.`,
      );
    }

    const uploaded = [];
    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const record = await uploadCatalogImageBuffer({
        buffer,
        contentType: file.type || 'application/octet-stream',
      });
      uploaded.push({ ...record, name: file.name });
    }
    scheduleMediaImageProcessing(uploaded.map((file) => file.originalKey));

    return NextResponse.json({ success: true, files: uploaded }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
