import type { StorefrontSettings } from '@/types/storefront';

interface ApiEnvelope {
  success?: boolean;
  error?: { code?: string; message?: string };
}

async function readJson<T = Record<string, unknown>>(response: Response): Promise<T & ApiEnvelope> {
  try {
    return (await response.json()) as T & ApiEnvelope;
  } catch {
    return {} as T & ApiEnvelope;
  }
}

/** Save the whole storefront settings object; returns a safe error message on failure. */
export async function saveStorefrontSettings(next: StorefrontSettings): Promise<string | void> {
  let response: Response;
  try {
    response = await fetch('/api/admin/storefront', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    });
  } catch {
    throw new Error(
      'Could not save storefront settings. Please check your connection and try again.',
    );
  }

  const data = await readJson<{ settings?: StorefrontSettings }>(response);
  if (!response.ok || data.success === false) {
    return data.error?.message || 'Could not save storefront settings. Please try again.';
  }
  return;
}
