import { AppError } from '@/backend/errors';
import { withDefaults } from '@/lib/storefront/settings';
import type { StorefrontSettings } from '@/types/storefront';
import * as repo from './storefront.repository';
import { formatIssues, storefrontSettingsInputSchema } from './storefront.validation';

/** Storefront settings business rules: validation, defaults and persistence. */

export async function getSavedStorefrontSettings(): Promise<unknown | null> {
  return repo.getSavedStorefrontSettings();
}

export async function getStorefrontSettings(): Promise<StorefrontSettings> {
  return withDefaults(await repo.getSavedStorefrontSettings());
}

export async function updateStorefrontSettings(input: unknown): Promise<StorefrontSettings> {
  const parsed = storefrontSettingsInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError('VALIDATION_ERROR', formatIssues(parsed.error));
  }
  const settings = withDefaults(parsed.data);
  await repo.saveStorefrontSettings(settings);
  return settings;
}
