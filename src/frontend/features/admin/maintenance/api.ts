interface ApiEnvelope {
  success?: boolean;
  error?: { code?: string; message?: string };
}

export interface ImageCleanupResult {
  scanned: number;
  deleted: number;
  failed: number;
}

const FALLBACK_ERROR = 'Could not clean up images. Please try again.';

async function readJson<T>(response: Response): Promise<(T & ApiEnvelope) | null> {
  try {
    return (await response.json()) as T & ApiEnvelope;
  } catch {
    return null;
  }
}

/** Run the server-side orphaned image cleanup and return its counts. */
export async function cleanupImages(): Promise<ImageCleanupResult> {
  const response = await fetch('/api/admin/maintenance/cleanup-images', { method: 'POST' });
  const data = await readJson<ImageCleanupResult>(response);

  if (!response.ok || data?.success !== true) {
    throw new Error(data?.error?.message || FALLBACK_ERROR);
  }
  if (
    typeof data.scanned !== 'number' ||
    typeof data.deleted !== 'number' ||
    typeof data.failed !== 'number'
  ) {
    throw new Error(FALLBACK_ERROR);
  }

  return { scanned: data.scanned, deleted: data.deleted, failed: data.failed };
}
