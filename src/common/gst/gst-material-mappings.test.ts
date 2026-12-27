import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GST_MATERIAL_KEY,
  GST_MATERIAL_KEYS,
  GST_MATERIAL_MAPPINGS,
  getGstMaterialMapping,
  isGstMaterialKey,
  isValidGstRatePercent,
  isValidHsnCode,
} from './gst-material-mappings';

describe('GST material mappings', () => {
  it('defines every initial suggested mapping', () => {
    expect(GST_MATERIAL_MAPPINGS).toEqual([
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
    ]);
  });

  it('keeps keys and mappings in sync with unique keys', () => {
    expect(GST_MATERIAL_MAPPINGS.map((mapping) => mapping.key)).toEqual([...GST_MATERIAL_KEYS]);
    expect(new Set(GST_MATERIAL_KEYS).size).toBe(GST_MATERIAL_KEYS.length);
  });

  it('defaults to Artificial Leather (PU / Faux)', () => {
    expect(DEFAULT_GST_MATERIAL_KEY).toBe('artificial_leather');
    expect(getGstMaterialMapping(DEFAULT_GST_MATERIAL_KEY)).toEqual({
      key: 'artificial_leather',
      label: 'Artificial Leather (PU / Faux)',
      hsnCode: '42022210',
      gstRatePercent: 18,
    });
  });

  it('looks up mappings and rejects unknown material keys', () => {
    expect(getGstMaterialMapping('cotton')).toMatchObject({
      hsnCode: '42022220',
      gstRatePercent: 5,
    });
    expect(getGstMaterialMapping('other')).toMatchObject({
      hsnCode: null,
      gstRatePercent: null,
    });
    expect(getGstMaterialMapping('unknown')).toBeNull();
    expect(getGstMaterialMapping(null)).toBeNull();
    expect(isGstMaterialKey('jute')).toBe(true);
    expect(isGstMaterialKey('silk')).toBe(false);
    expect(isGstMaterialKey(42)).toBe(false);
  });
});

describe('GST classification validation helpers', () => {
  it('validates 4 to 8 digit HSN codes', () => {
    expect(isValidHsnCode('4202')).toBe(true);
    expect(isValidHsnCode('42022210')).toBe(true);
    expect(isValidHsnCode(' 42022210 ')).toBe(true);
    expect(isValidHsnCode('123')).toBe(false);
    expect(isValidHsnCode('123456789')).toBe(false);
    expect(isValidHsnCode('ABCD')).toBe(false);
    expect(isValidHsnCode('')).toBe(false);
    expect(isValidHsnCode(null)).toBe(false);
    expect(isValidHsnCode(undefined)).toBe(false);
  });

  it('validates GST rates between 0 and 100 percent', () => {
    expect(isValidGstRatePercent(0)).toBe(true);
    expect(isValidGstRatePercent(5)).toBe(true);
    expect(isValidGstRatePercent(18)).toBe(true);
    expect(isValidGstRatePercent(12.5)).toBe(true);
    expect(isValidGstRatePercent(100)).toBe(true);
    expect(isValidGstRatePercent(-1)).toBe(false);
    expect(isValidGstRatePercent(100.5)).toBe(false);
    expect(isValidGstRatePercent(Number.NaN)).toBe(false);
    expect(isValidGstRatePercent(Number.POSITIVE_INFINITY)).toBe(false);
    expect(isValidGstRatePercent(null)).toBe(false);
    expect(isValidGstRatePercent(undefined)).toBe(false);
  });
});
