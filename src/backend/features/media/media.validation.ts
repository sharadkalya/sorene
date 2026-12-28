import { z } from 'zod';
import { MAX_IMAGE_UPLOAD_BYTES, MAX_IMAGE_UPLOAD_FILES } from '@/common/media';

/** Zod schemas for admin media upload coordination. */

const MAX_IMAGE_MB = Math.round(MAX_IMAGE_UPLOAD_BYTES / (1024 * 1024));

export const presignUploadSchema = z.object({
  files: z
    .array(
      z.object({
        name: z.string().trim().max(255, 'File name is too long').optional(),
        type: z.string().trim().min(1, 'Image type is required').max(100, 'Image type is too long'),
        size: z
          .number()
          .int('Image size is invalid')
          .positive('Image size is invalid')
          .max(MAX_IMAGE_UPLOAD_BYTES, `Each image must be smaller than ${MAX_IMAGE_MB}MB.`),
      }),
    )
    .min(1, 'Select at least one image.')
    .max(MAX_IMAGE_UPLOAD_FILES, `You can upload at most ${MAX_IMAGE_UPLOAD_FILES} images at once.`),
});

export const confirmUploadSchema = z.object({
  keys: z
    .array(z.string().trim().min(1, 'Image key is required').max(500, 'Image key is too long'))
    .min(1, 'No uploaded images to confirm.')
    .max(MAX_IMAGE_UPLOAD_FILES, `You can confirm at most ${MAX_IMAGE_UPLOAD_FILES} images at once.`),
});

export type PresignUploadInput = z.infer<typeof presignUploadSchema>;
export type ConfirmUploadInput = z.infer<typeof confirmUploadSchema>;

export function formatIssues(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join('; ');
}
