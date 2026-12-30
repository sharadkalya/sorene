/** Shared product metadata for key-feature icons and structured dimensions. */

export const DIMENSION_UNIT_VALUES = ['cm', 'mm', 'in'] as const;
export type DimensionUnit = (typeof DIMENSION_UNIT_VALUES)[number];
export const DEFAULT_DIMENSION_UNIT: DimensionUnit = 'cm';

export const DIMENSION_UNITS: readonly { value: DimensionUnit; label: string }[] = [
  { value: 'cm', label: 'Centimetres (cm)' },
  { value: 'mm', label: 'Millimetres (mm)' },
  { value: 'in', label: 'Inches (in)' },
];

export function isDimensionUnit(value: unknown): value is DimensionUnit {
  return (
    typeof value === 'string' && (DIMENSION_UNIT_VALUES as readonly string[]).includes(value)
  );
}

export interface ProductDimensions {
  unit: DimensionUnit;
  length: number;
  width: number;
  height: number;
}

export const KEY_FEATURE_ICON_KEYS = [
  'ruler',
  'key',
  'laptop',
  'strap',
  'carry',
  'pocket',
  'closure',
  'inside',
  'material',
  'cord',
] as const;
export type KeyFeatureIconKey = (typeof KEY_FEATURE_ICON_KEYS)[number];

export const KEY_FEATURE_ICONS: readonly {
  key: KeyFeatureIconKey;
  label: string;
  path: string;
}[] = [
  { key: 'ruler', label: 'Length or drop', path: 'M3 12h26v8H3zM8 12v3.5M12 12v5M16 12v3.5M20 12v5M24 12v3.5' },
  { key: 'key', label: 'Key or latch', path: 'M16 4v5M13 9h6v5h-6zM16 14v4M16 18a5 5 0 1 0 .01 0M16 23h.01' },
  { key: 'laptop', label: 'Laptop', path: 'M7 7h18v13H7zM4 24h24M4 24l3-4M28 24l-3-4' },
  { key: 'strap', label: 'Strap or handle', path: 'M5 25C5 10 11 5 16 5s11 5 11 20M3.5 25h3v3h-3zM25.5 25h3v3h-3zM11 9.5l1.5 2.5M21 9.5L19.5 12' },
  { key: 'carry', label: 'Carry', path: 'M8 14h16l1.5 12h-19zM11 14V11a5 5 0 0 1 10 0v3M6.5 26C2 16 6 4 16 4s14 12 9.5 22' },
  { key: 'pocket', label: 'Pocket', path: 'M5 8h22v18H5zM5 15h22M9 11.5h14M21 11.5v2.5' },
  { key: 'closure', label: 'Closure', path: 'M5 9h22v17H5zM5 9l2 9 9 2.5 9-2.5 2-9M16 20.5v2' },
  { key: 'inside', label: 'Inside compartment', path: 'M6 9h20l-2 18H8zM6 9c3 3 17 3 20 0M11 9V7a5 5 0 0 1 10 0v2' },
  { key: 'material', label: 'Material or finish', path: 'M6 25C6 12 14 6 26 6c0 12-7 19-17 19M6 28c2-7 7-12 13-15' },
  { key: 'cord', label: 'Cord', path: 'M4 14h24M4 18h24M16 12a4 4 0 1 0 .01 0M15 20l-2 8M17.5 20l2 6' },
];

export function isKeyFeatureIconKey(value: unknown): value is KeyFeatureIconKey {
  return (
    typeof value === 'string' && (KEY_FEATURE_ICON_KEYS as readonly string[]).includes(value)
  );
}

export function getKeyFeatureIconPath(key: KeyFeatureIconKey): string {
  return KEY_FEATURE_ICONS.find((icon) => icon.key === key)?.path ?? KEY_FEATURE_ICONS[KEY_FEATURE_ICONS.length - 1].path;
}

export interface ProductKeyFeature {
  icon?: KeyFeatureIconKey | null;
  title: string;
  info: string;
}
