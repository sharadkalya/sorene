import { describe, expect, it } from 'vitest';
import { GST_MATERIAL_KEYS } from '@/common/gst/gst-material-mappings';
import {
  categoryInputSchema,
  productCreateSchema,
  productUpdateSchema,
} from './catalog.validation';

describe('catalog validation', () => {
  it('accepts a valid category', () => {
    const result = categoryInputSchema.safeParse({ name: 'Tote Bags', isActive: true });
    expect(result.success).toBe(true);
  });

  it('rejects a category without a name', () => {
    const result = categoryInputSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it('accepts a valid product and applies defaults', () => {
    const result = productCreateSchema.safeParse({
      name: 'The Arch Bag',
      description: 'A structured handbag.',
      price: 240,
      categories: ['cat1', 'cat2'],
      collections: ['col1'],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe('draft');
      expect(result.data.images).toEqual([]);
      expect(result.data.featured).toBe(false);
    }
  });

  it('accepts a minimal draft product with only a name', () => {
    const result = productCreateSchema.safeParse({ name: 'The Arch Bag' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.description).toBe('');
      expect(result.data.price).toBe(0);
      expect(result.data.status).toBe('draft');
      expect(result.data.primaryMaterial).toBe('artificial_leather');
      expect(result.data.categories).toEqual([]);
      expect(result.data.collections).toEqual([]);
    }
  });

  it('rejects a negative price', () => {
    const result = productCreateSchema.safeParse({
      name: 'Bag',
      description: 'Desc',
      price: -5,
    });
    expect(result.success).toBe(false);
  });

  it('allows partial updates without injecting create defaults', () => {
    const result = productUpdateSchema.safeParse({ price: 300 });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ price: 300 });
    }
  });

  it('limits images to 12', () => {
    const result = productCreateSchema.safeParse({
      name: 'Bag',
      description: 'Desc',
      price: 100,
      images: Array.from({ length: 13 }, (_, index) => `https://example.com/${index}.jpg`),
    });
    expect(result.success).toBe(false);
  });

  it('defaults stockQuantity to 0 and accepts the optional detail fields', () => {
    const result = productCreateSchema.safeParse({
      name: 'Bag',
      description: 'Desc',
      price: 100,
      materialInfo: 'Full-grain leather',
      manufacturingInfo: 'Handcrafted in Kolkata',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.stockQuantity).toBe(0);
      expect(result.data.materialInfo).toBe('Full-grain leather');
      expect(result.data.manufacturingInfo).toBe('Handcrafted in Kolkata');
    }
  });

  it('coerces a numeric string stockQuantity to a number', () => {
    const result = productCreateSchema.safeParse({
      name: 'Bag',
      description: 'Desc',
      price: 100,
      stockQuantity: '7',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.stockQuantity).toBe(7);
    }
  });

  it('rejects a negative stockQuantity', () => {
    const result = productCreateSchema.safeParse({
      name: 'Bag',
      description: 'Desc',
      price: 100,
      stockQuantity: -1,
    });
    expect(result.success).toBe(false);
  });

  it('rejects a non-integer stockQuantity', () => {
    const result = productCreateSchema.safeParse({
      name: 'Bag',
      description: 'Desc',
      price: 100,
      stockQuantity: 2.5,
    });
    expect(result.success).toBe(false);
  });

  it('rejects material info over 500 characters', () => {
    const result = productCreateSchema.safeParse({
      name: 'Bag',
      description: 'Desc',
      price: 100,
      materialInfo: 'x'.repeat(501),
    });
    expect(result.success).toBe(false);
  });

  it('rejects manufacturing info over 500 characters', () => {
    const result = productCreateSchema.safeParse({
      name: 'Bag',
      description: 'Desc',
      price: 100,
      manufacturingInfo: 'x'.repeat(501),
    });
    expect(result.success).toBe(false);
  });

  it('accepts a named color with a 3 or 6 digit hex code', () => {
    const short = productCreateSchema.safeParse({
      name: 'Bag',
      color: { name: 'Sun bright', hex: '#fff' },
    });
    expect(short.success).toBe(true);
    if (short.success) {
      expect(short.data.color).toEqual({ name: 'Sun bright', hex: '#fff' });
    }

    const full = productCreateSchema.safeParse({
      name: 'Bag',
      color: { name: 'Sun bright', hex: '#FFFFFF' },
    });
    expect(full.success).toBe(true);
  });

  it('accepts every product status and rejects unknown ones', () => {
    for (const status of ['draft', 'published', 'out_of_stock', 'coming_soon', 'archived']) {
      const result = productCreateSchema.safeParse({ name: 'Bag', status });
      expect(result.success).toBe(true);
    }

    expect(productCreateSchema.safeParse({ name: 'Bag', status: 'active' }).success).toBe(false);
    expect(productCreateSchema.safeParse({ name: 'Bag', status: 'unknown' }).success).toBe(false);
  });

  it('accepts a hover image URL or null and rejects an empty value', () => {
    const selected = productUpdateSchema.safeParse({
      images: ['https://example.com/1.jpg', 'https://example.com/2.jpg'],
      hoverImage: 'https://example.com/2.jpg',
    });
    expect(selected.success).toBe(true);

    expect(productUpdateSchema.safeParse({ hoverImage: null }).success).toBe(true);
    expect(productUpdateSchema.safeParse({ hoverImage: '' }).success).toBe(false);
  });

  it('accepts optional lifestyle, transparent background and pouch photos', () => {
    const result = productUpdateSchema.safeParse({
      lifestyleImage: 'https://example.com/1.jpg',
      cutoutImage: 'https://example.com/cutout.png',
      pouchImage: 'https://example.com/pouch.webp',
    });
    expect(result.success).toBe(true);

    expect(
      productUpdateSchema.safeParse({
        lifestyleImage: null,
        cutoutImage: null,
        pouchImage: null,
      }).success,
    ).toBe(true);
  });

  it('requires the transparent background photo to be PNG or WebP', () => {
    expect(
      productUpdateSchema.safeParse({ cutoutImage: 'https://example.com/cutout.jpg' }).success,
    ).toBe(false);
    expect(
      productUpdateSchema.safeParse({ cutoutImage: 'https://example.com/cutout.webp' }).success,
    ).toBe(true);
  });

  it('rejects an invalid color hex or missing color name', () => {
    const badHex = productCreateSchema.safeParse({
      name: 'Bag',
      color: { name: 'Sun bright', hex: 'white' },
    });
    expect(badHex.success).toBe(false);

    const noName = productCreateSchema.safeParse({
      name: 'Bag',
      color: { name: ' ', hex: '#fff' },
    });
    expect(noName.success).toBe(false);
  });

  it('defaults new product return and exchange policies', () => {
    const result = productCreateSchema.safeParse({ name: 'Bag' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.returnAllowed).toBe(true);
      expect(result.data.returnPeriodDays).toBe(7);
      expect(result.data.exchangeAllowed).toBe(true);
      expect(result.data.exchangePeriodDays).toBe(7);
      expect(result.data.keyFeatures).toEqual([]);
      expect(result.data.specifications).toEqual([]);
      expect(result.data.faqs).toEqual([]);
      expect(result.data.relatedProducts).toEqual([]);
    }
  });

  it('accepts an optional HSN code and product-specific GST rate', () => {
    const result = productCreateSchema.safeParse({
      name: 'Bag',
      hsnCode: '42022110',
      gstRatePercent: 12,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.hsnCode).toBe('42022110');
      expect(result.data.gstRatePercent).toBe(12);
    }
  });

  it('accepts every configured primary material and rejects unknown ones', () => {
    for (const primaryMaterial of GST_MATERIAL_KEYS) {
      const result = productCreateSchema.safeParse({ name: 'Bag', primaryMaterial });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.primaryMaterial).toBe(primaryMaterial);
      }
    }

    expect(
      productCreateSchema.safeParse({ name: 'Bag', primaryMaterial: 'silk' }).success,
    ).toBe(false);
    expect(
      productUpdateSchema.safeParse({ primaryMaterial: 'silk' }).success,
    ).toBe(false);
  });

  it('allows valid manual HSN and GST overrides independent of the material mapping', () => {
    const result = productCreateSchema.safeParse({
      name: 'Bag',
      primaryMaterial: 'cotton',
      hsnCode: '42022210',
      gstRatePercent: 18,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.primaryMaterial).toBe('cotton');
      expect(result.data.hsnCode).toBe('42022210');
      expect(result.data.gstRatePercent).toBe(18);
    }
  });

  it('treats blank or null HSN and GST rate as clearing the value', () => {
    const created = productCreateSchema.safeParse({
      name: 'Bag',
      hsnCode: '',
      gstRatePercent: '',
    });
    expect(created.success).toBe(true);
    if (created.success) {
      expect(created.data.hsnCode).toBeNull();
      expect(created.data.gstRatePercent).toBeNull();
    }

    const updated = productUpdateSchema.safeParse({
      hsnCode: null,
      gstRatePercent: null,
    });
    expect(updated.success).toBe(true);
    if (updated.success) {
      expect(updated.data).toEqual({ hsnCode: null, gstRatePercent: null });
    }
  });

  it('rejects malformed HSN codes and out-of-range GST rates', () => {
    expect(productCreateSchema.safeParse({ name: 'Bag', hsnCode: '123' }).success).toBe(false);
    expect(productCreateSchema.safeParse({ name: 'Bag', hsnCode: 'ABCD' }).success).toBe(false);
    expect(productCreateSchema.safeParse({ name: 'Bag', gstRatePercent: -1 }).success).toBe(false);
    expect(productCreateSchema.safeParse({ name: 'Bag', gstRatePercent: 101 }).success).toBe(false);
  });

  it('accepts richer product information', () => {
    const result = productCreateSchema.safeParse({
      name: 'Bag',
      keyFeatures: [{ icon: 'material', title: 'Structured silhouette', info: 'Holds its shape' }],
      specifications: [{ label: 'Dimensions', value: '30 x 20 cm' }],
      whatsIncluded: ['Dust bag'],
      deliveryInfo: 'Ships in 3 days',
      returnAllowed: false,
      returnPeriodDays: 7,
      exchangeAllowed: true,
      exchangePeriodDays: 10,
      warrantyInfo: '6 month warranty',
      faqs: [{ question: 'Is it leather?', answer: 'Yes.' }],
      relatedProducts: ['507f1f77bcf86cd799439011'],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.keyFeatures).toEqual([
        { icon: 'material', title: 'Structured silhouette', info: 'Holds its shape' },
      ]);
    }
  });

  it('accepts key feature icon, title and info and rejects invalid input', () => {
    const parsed = productUpdateSchema.safeParse({
      keyFeatures: [
        { title: 'Flap closure' },
        { icon: 'key', title: 'Key latch', info: 'Easy to find' },
      ],
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.keyFeatures).toEqual([
        { icon: null, title: 'Flap closure', info: '' },
        { icon: 'key', title: 'Key latch', info: 'Easy to find' },
      ]);
    }

    expect(
      productUpdateSchema.safeParse({
        keyFeatures: [{ icon: 'unknown', title: 'Key latch', info: '' }],
      }).success,
    ).toBe(false);
    expect(
      productUpdateSchema.safeParse({
        keyFeatures: [{ icon: 'key', title: ' ', info: '' }],
      }).success,
    ).toBe(false);
  });

  it('accepts structured dimensions and validates unit and positive numbers', () => {
    const parsed = productCreateSchema.safeParse({
      name: 'Bag',
      dimensions: { unit: 'mm', length: 280, width: 220, height: 80 },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.dimensions).toEqual({
        unit: 'mm',
        length: 280,
        width: 220,
        height: 80,
      });
    }

    const defaultUnit = productCreateSchema.safeParse({
      name: 'Bag',
      dimensions: { length: 28, width: 22, height: 8 },
    });
    expect(defaultUnit.success).toBe(true);
    if (defaultUnit.success) {
      expect(defaultUnit.data.dimensions?.unit).toBe('cm');
    }

    expect(
      productCreateSchema.safeParse({
        name: 'Bag',
        dimensions: { unit: 'km', length: 28, width: 22, height: 8 },
      }).success,
    ).toBe(false);
    expect(
      productCreateSchema.safeParse({
        name: 'Bag',
        dimensions: { unit: 'cm', length: 0, width: 22, height: 8 },
      }).success,
    ).toBe(false);
    expect(
      productCreateSchema.safeParse({
        name: 'Bag',
        dimensions: { unit: 'cm', length: 'abc', width: 22, height: 8 },
      }).success,
    ).toBe(false);
  });

  it('rejects enabled return or exchange policies without a period', () => {
    const noReturnPeriod = productCreateSchema.safeParse({
      name: 'Bag',
      returnAllowed: true,
      returnPeriodDays: null,
    });
    expect(noReturnPeriod.success).toBe(false);

    const noExchangePeriod = productCreateSchema.safeParse({
      name: 'Bag',
      exchangeAllowed: true,
      exchangePeriodDays: null,
    });
    expect(noExchangePeriod.success).toBe(false);
  });

  it('rejects invalid policy periods, specifications and FAQs', () => {
    expect(
      productCreateSchema.safeParse({ name: 'Bag', returnPeriodDays: 0 }).success,
    ).toBe(false);
    expect(
      productCreateSchema.safeParse({ name: 'Bag', exchangePeriodDays: 366 }).success,
    ).toBe(false);
    expect(
      productCreateSchema.safeParse({
        name: 'Bag',
        specifications: [{ label: 'Dimensions', value: '' }],
      }).success,
    ).toBe(false);
    expect(
      productCreateSchema.safeParse({
        name: 'Bag',
        faqs: [{ question: 'Question', answer: '' }],
      }).success,
    ).toBe(false);
  });
});
