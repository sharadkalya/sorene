/**
 * localStorage persistence helpers for Redux slices. Safe on the server and
 * when storage is unavailable (private mode, quota).
 */
export function loadStorageItems<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function persistStorageItems<T>(key: string, items: T[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore storage failures (private mode, quota) - state still works in memory.
  }
}
