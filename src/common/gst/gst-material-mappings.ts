/**
 * Centralized, provisional GST and HSN suggestions by primary material.
 *
 * These mappings are shared by the admin product editor and backend validation.
 * They are starting suggestions only and are not a definitive legal
 * classification; admins may override HSN and GST values independently.
 */

export const GST_MATERIAL_KEYS = [
  'artificial_leather',
  'plastic_pvc',
  'textile_polyester',
  'cotton',
  'jute',
  'other',
] as const;

export type GstMaterialKey = (typeof GST_MATERIAL_KEYS)[number];

export interface GstMaterialMapping {
  key: GstMaterialKey;
  label: string;
  hsnCode: string | null;
  gstRatePercent: number | null;
}

export const DEFAULT_GST_MATERIAL_KEY: GstMaterialKey = 'artificial_leather';

export const GST_MATERIAL_MAPPINGS: readonly GstMaterialMapping[] = [
  {
    key: 'artificial_leather',
    label: 'Artificial Leather (PU / Faux)',
    hsnCode: '42022210',
    gstRatePercent: 18,
  },
  {
    key: 'plastic_pvc',
    label: 'Plastic sheet / PVC surface',
    hsnCode: '42022210',
    gstRatePercent: 18,
  },
  {
    key: 'textile_polyester',
    label: 'Textile / Polyester',
    hsnCode: '42022290',
    gstRatePercent: 18,
  },
  {
    key: 'cotton',
    label: 'Cotton',
    hsnCode: '42022220',
    gstRatePercent: 5,
  },
  {
    key: 'jute',
    label: 'Jute',
    hsnCode: '42022230',
    gstRatePercent: 5,
  },
  {
    key: 'other',
    label: 'Other',
    hsnCode: null,
    gstRatePercent: null,
  },
];

export const HSN_CODE_PATTERN = /^\d{4,8}$/;
export const GST_RATE_MIN_PERCENT = 0;
export const GST_RATE_MAX_PERCENT = 100;

const MAPPING_BY_KEY = new Map(
  GST_MATERIAL_MAPPINGS.map((mapping) => [mapping.key, mapping]),
);

export function isGstMaterialKey(value: unknown): value is GstMaterialKey {
  return typeof value === 'string' && (GST_MATERIAL_KEYS as readonly string[]).includes(value);
}

export function getGstMaterialMapping(
  key: GstMaterialKey | string | null | undefined,
): GstMaterialMapping | null {
  if (!isGstMaterialKey(key)) return null;
  return MAPPING_BY_KEY.get(key) ?? null;
}

export function isValidHsnCode(value: string | null | undefined): value is string {
  return typeof value === 'string' && HSN_CODE_PATTERN.test(value.trim());
}

export function isValidGstRatePercent(value: number | null | undefined): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= GST_RATE_MIN_PERCENT &&
    value <= GST_RATE_MAX_PERCENT
  );
}
