import { getMongoConnection } from '@/backend/integrations/database/connection';
import StorefrontSettingsModel from '@/backend/integrations/database/models/StorefrontSettings';
import type { StorefrontSettings } from '@/types/storefront';

/** Persistence for the single storefront-settings document. */

export async function getSavedStorefrontSettings(): Promise<unknown | null> {
  await getMongoConnection();
  const doc = await StorefrontSettingsModel.findOne().lean().exec();
  if (!doc) return null;
  return (doc as { settings?: unknown }).settings ?? null;
}

export async function saveStorefrontSettings(settings: StorefrontSettings): Promise<void> {
  await getMongoConnection();
  const existing = await StorefrontSettingsModel.findOne().select({ _id: 1 }).exec();
  if (existing) {
    await StorefrontSettingsModel.updateOne({ _id: existing._id }, { $set: { settings } }).exec();
    return;
  }
  await StorefrontSettingsModel.create({ settings });
}
