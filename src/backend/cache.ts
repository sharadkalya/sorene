import { revalidateTag } from 'next/cache';

export const SITE_THEME_TAG = 'site-theme';
export const STOREFRONT_SETTINGS_TAG = 'storefront-settings';
export const STOREFRONT_CATALOG_TAG = 'storefront-catalog';

function expireTag(tag: string): void {
  try {
    revalidateTag(tag, { expire: 0 });
  } catch (error) {
    console.error(`Failed to revalidate cache tag ${tag}:`, error);
  }
}

/** Expire cached theme reads after an admin theme update. */
export function revalidateThemeCache(): void {
  expireTag(SITE_THEME_TAG);
}

/** Expire cached storefront settings after an admin settings update. */
export function revalidateSettingsCache(): void {
  expireTag(STOREFRONT_SETTINGS_TAG);
}

/** Expire cached storefront catalog data after an admin catalog mutation. */
export function revalidateCatalogCache(): void {
  expireTag(STOREFRONT_CATALOG_TAG);
}
