import { unstable_cache } from 'next/cache';
import { AppError } from '@/backend/errors';
import { SITE_THEME_TAG } from '@/backend/cache';
import { isBuildPhase } from '@/common/env';
import { DEFAULT_THEME } from '@/common/themes';
import { getOrCreateSettings, updateSettingsTheme } from './settings.repository';
import { formatIssues, themeSchema } from './settings.validation';

const loadCachedTheme = unstable_cache(
  async () => (await getOrCreateSettings()).theme,
  ['site-theme'],
  { tags: [SITE_THEME_TAG] },
);

/**
 * Resolve the active theme, tolerating the build phase and a missing/unreachable
 * database so that static rendering never hard-fails on theme lookup.
 */
export async function getTheme(): Promise<string> {
  if (isBuildPhase()) {
    return DEFAULT_THEME;
  }

  if (!process.env.MONGODB_URI) {
    console.warn('MONGODB_URI not set, using default theme');
    return DEFAULT_THEME;
  }

  try {
    return await loadCachedTheme();
  } catch (error) {
    console.error('Error fetching theme from DB, using default theme:', error);
    return DEFAULT_THEME;
  }
}

export async function updateTheme(input: unknown): Promise<string> {
  const parsed = themeSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError('VALIDATION_ERROR', formatIssues(parsed.error));
  }
  const result = await updateSettingsTheme(parsed.data);
  return result.theme;
}
