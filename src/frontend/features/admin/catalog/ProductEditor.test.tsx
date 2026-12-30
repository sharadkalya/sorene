// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminProductRecord } from '@/backend/features/catalog/catalog.types';

const mocks = vi.hoisted(() => ({
  refresh: vi.fn(),
  updateProduct: vi.fn(),
  scrollIntoView: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));

vi.mock('./api', () => ({
  updateProduct: mocks.updateProduct,
}));

import ProductEditor from './ProductEditor';

const product: AdminProductRecord = {
  id: 'p1',
  name: 'The Arch Bag',
  slug: 'the-arch-bag',
  description: 'A structured handbag.',
  price: 240,
  compareAtPrice: null,
  images: [],
  hoverImage: null,
  categories: [],
  collections: [],
  status: 'draft',
  featured: false,
  materialInfo: '',
  manufacturingInfo: '',
  primaryMaterial: 'artificial_leather',
  color: null,
  stockQuantity: 5,
  keyFeatures: [],
  specifications: [],
  whatsIncluded: [],
  deliveryInfo: '',
  returnAllowed: false,
  returnPeriodDays: null,
  exchangeAllowed: false,
  exchangePeriodDays: null,
  warrantyInfo: '',
  faqs: [],
  hsnCode: null,
  gstRatePercent: null,
  relatedProducts: [],
  createdAt: '',
  updatedAt: '',
};

const relatedProduct: AdminProductRecord = {
  ...product,
  id: 'p2',
  name: 'The Sling Bag',
  slug: 'the-sling-bag',
};

const category = {
  id: 'c1',
  name: 'Tote Bags',
  slug: 'tote-bags',
  description: '',
  imageUrl: '',
  isActive: true,
  createdAt: '',
  updatedAt: '',
};

let tops: Record<string, number>;
let animationFrames: FrameRequestCallback[];

function flushAnimationFrames() {
  const callbacks = animationFrames;
  animationFrames = [];
  act(() => {
    callbacks.forEach((callback) => callback(0));
  });
}

function renderEditor(
  overrides: Partial<AdminProductRecord> = {},
  products: AdminProductRecord[] = [],
) {
  const view = render(
    <ProductEditor
      product={{ ...product, ...overrides }}
      categories={[category]}
      collections={[]}
      products={products}
    />,
  );
  flushAnimationFrames();
  return view;
}

beforeEach(() => {
  vi.clearAllMocks();
  tops = {
    basics: 200,
    pricing: 900,
    description: 1400,
    details: 1900,
    images: 2400,
    organization: 2900,
  };
  animationFrames = [];
  Object.defineProperty(window, 'innerHeight', { value: 768, configurable: true });
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true, writable: true });
  Object.defineProperty(document.documentElement, 'scrollHeight', {
    value: 4000,
    configurable: true,
  });
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    animationFrames.push(callback);
    return animationFrames.length;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    const top = tops[this.id] ?? 5000;
    return {
      x: 0,
      y: top,
      width: 800,
      height: 400,
      top,
      right: 800,
      bottom: top + 400,
      left: 0,
      toJSON: () => ({}),
    } as DOMRect;
  });
  Element.prototype.scrollIntoView = mocks.scrollIntoView;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ProductEditor', () => {
  it('marks a clicked section active and scrolls to it', () => {
    renderEditor();

    const pricing = screen.getByRole('button', { name: 'Pricing & stock' });
    expect(pricing.getAttribute('aria-current')).toBeNull();

    fireEvent.click(pricing);

    expect(pricing.getAttribute('aria-current')).toBe('location');
    expect(pricing.className).toContain('menu-active');
    expect(mocks.scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('updates the active section while scrolling', () => {
    renderEditor();

    tops = {
      basics: -300,
      pricing: 40,
      description: 600,
      details: 1100,
      images: 1600,
      organization: 2100,
    };
    Object.defineProperty(window, 'scrollY', { value: 500, configurable: true });
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    flushAnimationFrames();

    expect(screen.getByRole('button', { name: 'Pricing & stock' }).getAttribute('aria-current')).toBe(
      'location',
    );
  });

  it('selects the last section when scrolled to the bottom', () => {
    renderEditor();

    Object.defineProperty(window, 'scrollY', { value: 3300, configurable: true });
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    flushAnimationFrames();

    expect(screen.getByRole('button', { name: 'GST & HSN' }).getAttribute('aria-current')).toBe(
      'location',
    );
  });

  it('saves the full product payload', async () => {
    mocks.updateProduct.mockResolvedValue(product);
    renderEditor();

    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    expect(mocks.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({
        name: 'The Arch Bag',
        description: 'A structured handbag.',
        price: 240,
        compareAtPrice: null,
        status: 'draft',
        featured: false,
        stockQuantity: 5,
        categories: [],
        collections: [],
      }),
    );
    expect(await screen.findByText('Changes saved.')).toBeTruthy();
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it('loads and saves optional HSN code and GST rate', async () => {
    mocks.updateProduct.mockResolvedValue(product);
    renderEditor({ hsnCode: '42022110', gstRatePercent: 12 });

    expect((screen.getByPlaceholderText('4 to 8 digits') as HTMLInputElement).value).toBe(
      '42022110',
    );
    expect((screen.getByPlaceholderText('e.g. 18') as HTMLInputElement).value).toBe('12');

    fireEvent.change(screen.getByPlaceholderText('e.g. 18'), { target: { value: '5' } });
    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    expect(mocks.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({ hsnCode: '42022110', gstRatePercent: 5 }),
    );
  });

  it('validates HSN and GST rate before saving', async () => {
    renderEditor();
    fireEvent.change(screen.getByPlaceholderText('4 to 8 digits'), { target: { value: '12' } });
    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    expect(await screen.findByText('HSN code must be 4 to 8 digits.')).toBeTruthy();
    expect(mocks.updateProduct).not.toHaveBeenCalled();
  });

  it('shows validation errors before saving', async () => {
    renderEditor();

    fireEvent.change(screen.getByPlaceholderText('Product name'), { target: { value: ' ' } });
    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    expect(await screen.findByText('Product name is required.')).toBeTruthy();
    expect(mocks.updateProduct).not.toHaveBeenCalled();
  });

  it('offers every product status and saves the selected status', async () => {
    mocks.updateProduct.mockResolvedValue(product);
    renderEditor();

    const status = screen.getByRole('combobox', { name: 'Status' }) as HTMLSelectElement;
    expect(screen.getByRole('option', { name: 'Draft' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Published' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Out of stock' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Coming soon' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Archived' })).toBeTruthy();

    fireEvent.change(status, { target: { value: 'out_of_stock' } });
    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    expect(mocks.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({ status: 'out_of_stock' }),
    );
  });

  it('shows hover image guidance and saves the selected hover image', async () => {
    mocks.updateProduct.mockResolvedValue(product);
    renderEditor({
      images: [
        'https://example.com/one.jpg',
        'https://example.com/two.jpg',
        'https://example.com/three.jpg',
      ],
    });

    expect(
      screen.getByText(/Choose the image shoppers see when they hover over this product card/i),
    ).toBeTruthy();
    const radios = screen.getAllByRole('radio', { name: /Hover image/ });
    expect(radios).toHaveLength(3);

    fireEvent.click(screen.getByRole('radio', { name: 'Hover image 3' }));
    expect((screen.getByRole('radio', { name: 'Hover image 3' }) as HTMLInputElement).checked).toBe(
      true,
    );

    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    expect(mocks.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({ hoverImage: 'https://example.com/three.jpg' }),
    );
  });

  it('clears the hover image when that image is removed', async () => {
    mocks.updateProduct.mockResolvedValue(product);
    renderEditor({
      images: ['https://example.com/one.jpg', 'https://example.com/two.jpg'],
      hoverImage: 'https://example.com/two.jpg',
    });

    expect(
      (screen.getByRole('radio', { name: 'Hover image 2' }) as HTMLInputElement).checked,
    ).toBe(true);

    fireEvent.click(screen.getAllByRole('button', { name: 'Remove image' })[1]);

    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    expect(mocks.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({ hoverImage: null }),
    );
  });

  it('loads and saves lifestyle, transparent background and pouch photos', async () => {
    mocks.updateProduct.mockResolvedValue(product);
    renderEditor({
      images: ['https://example.com/one.jpg', 'https://example.com/two.png'],
      cutoutImage: 'https://example.com/cutout.png',
      pouchImage: 'https://example.com/pouch.webp',
    });

    expect(screen.getByRole('heading', { name: 'Lifestyle photo' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Photo with transparent background' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Pouch photo' })).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: 'Lifestyle photo 2' }));
    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    expect(mocks.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({
        lifestyleImage: 'https://example.com/two.png',
        cutoutImage: 'https://example.com/cutout.png',
        pouchImage: 'https://example.com/pouch.webp',
      }),
    );
  });

  it('clears the lifestyle photo when that image is removed', async () => {
    mocks.updateProduct.mockResolvedValue(product);
    renderEditor({
      images: ['https://example.com/one.jpg', 'https://example.com/two.jpg'],
      lifestyleImage: 'https://example.com/two.jpg',
    });

    fireEvent.click(screen.getAllByRole('button', { name: 'Remove image' })[1]);
    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    expect(mocks.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({ lifestyleImage: null }),
    );
  });

  it('saves a named color from the picker or direct hex code', async () => {
    mocks.updateProduct.mockResolvedValue(product);
    renderEditor();

    const colorHex = screen.getByPlaceholderText('#fff or #ffffff');
    fireEvent.change(colorHex, { target: { value: '#fff' } });
    expect((screen.getByLabelText('Pick color') as HTMLInputElement).value).toBe('#ffffff');

    fireEvent.change(screen.getByPlaceholderText('Sun bright'), {
      target: { value: 'Sun bright' },
    });

    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    expect(mocks.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({ color: { name: 'Sun bright', hex: '#ffffff' } }),
    );
  });

  it('loads and saves richer product information and related products', async () => {
    mocks.updateProduct.mockResolvedValue(product);
    renderEditor(
      {
        keyFeatures: [{ icon: 'material', title: 'Structured silhouette', info: 'Holds its shape' }],
        specifications: [{ label: 'Dimensions', value: '30 x 20 cm' }],
        whatsIncluded: ['Dust bag'],
        deliveryInfo: 'Ships in 3 days',
        returnAllowed: true,
        returnPeriodDays: 7,
        exchangeAllowed: true,
        exchangePeriodDays: 10,
        warrantyInfo: '6 month warranty',
        faqs: [{ question: 'Is it leather?', answer: 'Yes.' }],
        relatedProducts: [],
      },
      [product, relatedProduct],
    );

    expect((screen.getByLabelText('Key feature 1 title') as HTMLInputElement).value).toBe(
      'Structured silhouette',
    );
    expect((screen.getByLabelText('Key feature 1 info') as HTMLInputElement).value).toBe(
      'Holds its shape',
    );
    expect((screen.getByLabelText('Specification label 1') as HTMLInputElement).value).toBe(
      'Dimensions',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add key feature' }));
    fireEvent.change(screen.getByLabelText('Key feature 2 title'), {
      target: { value: 'Hand-stitched edges' },
    });
    fireEvent.change(screen.getByLabelText('Key feature 2 info'), {
      target: { value: 'Sewn by hand' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Remove included item 1' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'The Sling Bag' }));
    fireEvent.change(screen.getByPlaceholderText('Delivery details for this product'), {
      target: { value: 'Delivery updated' },
    });
    fireEvent.change(screen.getByLabelText('Return period (days)'), {
      target: { value: '5' },
    });

    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    expect(mocks.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({
        keyFeatures: [
          { icon: 'material', title: 'Structured silhouette', info: 'Holds its shape' },
          { icon: null, title: 'Hand-stitched edges', info: 'Sewn by hand' },
        ],
        specifications: [{ label: 'Dimensions', value: '30 x 20 cm' }],
        whatsIncluded: [],
        deliveryInfo: 'Delivery updated',
        returnAllowed: true,
        returnPeriodDays: 5,
        exchangeAllowed: true,
        exchangePeriodDays: 10,
        warrantyInfo: '6 month warranty',
        faqs: [{ question: 'Is it leather?', answer: 'Yes.' }],
        relatedProducts: ['p2'],
      }),
    );
  });

  it('selects a key feature icon from the modal and shows the preview', async () => {
    mocks.updateProduct.mockResolvedValue(product);
    renderEditor({
      keyFeatures: [{ icon: null, title: 'Key latch', info: 'Easy to find' }],
    });

    const preview = screen.getByLabelText('Selected icon preview');
    expect(preview.querySelector('svg')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Select icon' }));
    expect(screen.getByRole('dialog', { name: 'Select icon' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Select Key or latch icon' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Select Key or latch icon' }));

    expect(screen.queryByRole('dialog', { name: 'Select icon' })).toBeNull();
    expect(preview.querySelector('svg')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Change icon' })).toBeTruthy();

    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    expect(mocks.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({
        keyFeatures: [{ icon: 'key', title: 'Key latch', info: 'Easy to find' }],
      }),
    );
  });

  it('loads and saves structured dimensions with centimetres as the default unit', async () => {
    mocks.updateProduct.mockResolvedValue(product);
    const view = renderEditor({
      dimensions: { unit: 'mm', length: 280, width: 220, height: 80 },
    });

    expect((screen.getByLabelText('Dimension unit') as HTMLSelectElement).value).toBe('mm');
    expect((screen.getByLabelText('Length') as HTMLInputElement).value).toBe('280');
    expect((screen.getByLabelText('Width') as HTMLInputElement).value).toBe('220');
    expect((screen.getByLabelText('Height') as HTMLInputElement).value).toBe('80');

    fireEvent.change(screen.getByLabelText('Dimension unit'), { target: { value: 'cm' } });
    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '22' } });
    fireEvent.change(screen.getByLabelText('Height'), { target: { value: '8' } });

    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    expect(mocks.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({
        dimensions: { unit: 'cm', length: 280, width: 22, height: 8 },
      }),
    );

    view.unmount();
    renderEditor();
    expect((screen.getByLabelText('Dimension unit') as HTMLSelectElement).value).toBe('cm');
  });

  it('validates incomplete or non-positive dimensions', async () => {
    renderEditor();

    fireEvent.change(screen.getByLabelText('Length'), { target: { value: '28' } });
    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);
    expect(
      await screen.findByText('Enter length, width and height, or leave all dimensions empty.'),
    ).toBeTruthy();
    expect(mocks.updateProduct).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '22' } });
    fireEvent.change(screen.getByLabelText('Height'), { target: { value: '0' } });
    fireEvent.click(saveButtons[saveButtons.length - 1]);
    expect(await screen.findByText('Dimensions must be positive numbers.')).toBeTruthy();
    expect(mocks.updateProduct).not.toHaveBeenCalled();
  });

  it('validates the return period when returns are enabled', async () => {
    renderEditor();

    fireEvent.click(screen.getByRole('checkbox', { name: /Returns allowed/ }));
    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    expect(
      await screen.findByText('Return period is required when returns are allowed.'),
    ).toBeTruthy();
    expect(mocks.updateProduct).not.toHaveBeenCalled();
  });
});

describe('ProductEditor GST & HSN section', () => {
  it('defaults to Artificial Leather with its suggested HSN and GST rate', async () => {
    mocks.updateProduct.mockResolvedValue(product);
    renderEditor({ primaryMaterial: null, hsnCode: null, gstRatePercent: null });

    const material = screen.getByRole('combobox', {
      name: 'Primary material',
    }) as HTMLSelectElement;
    expect(material.value).toBe('artificial_leather');
    expect(screen.getByRole('option', { name: 'Artificial Leather (PU / Faux)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Plastic sheet / PVC surface' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Textile / Polyester' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Cotton' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Jute' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Other' })).toBeTruthy();

    expect((screen.getByLabelText('HSN code') as HTMLInputElement).value).toBe('42022210');
    expect((screen.getByLabelText('GST rate percent') as HTMLInputElement).value).toBe('18');
    expect(screen.getByText('HSN: default suggestion')).toBeTruthy();
    expect(screen.getByText('GST: default suggestion')).toBeTruthy();

    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    expect(mocks.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({
        primaryMaterial: 'artificial_leather',
        hsnCode: '42022210',
        gstRatePercent: 18,
      }),
    );
  });

  it('updates default suggestions when the material changes and clears them for Other', () => {
    renderEditor();

    const material = screen.getByRole('combobox', { name: 'Primary material' });
    fireEvent.change(material, { target: { value: 'cotton' } });
    expect((screen.getByLabelText('HSN code') as HTMLInputElement).value).toBe('42022220');
    expect((screen.getByLabelText('GST rate percent') as HTMLInputElement).value).toBe('5');

    fireEvent.change(material, { target: { value: 'other' } });
    expect((screen.getByLabelText('HSN code') as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText('GST rate percent') as HTMLInputElement).value).toBe('');
    expect(screen.getByText('HSN: not configured')).toBeTruthy();
    expect(screen.getByText('GST: not configured')).toBeTruthy();
  });

  it('keeps manual overrides independently and resets to material defaults on request', () => {
    renderEditor();

    const material = screen.getByRole('combobox', { name: 'Primary material' });
    fireEvent.change(screen.getByLabelText('HSN code'), { target: { value: '99999999' } });
    expect(screen.getByText('HSN: manual override')).toBeTruthy();
    expect(screen.getByText('GST: default suggestion')).toBeTruthy();

    fireEvent.change(material, { target: { value: 'jute' } });
    expect((screen.getByLabelText('HSN code') as HTMLInputElement).value).toBe('99999999');
    expect((screen.getByLabelText('GST rate percent') as HTMLInputElement).value).toBe('5');

    fireEvent.change(screen.getByLabelText('GST rate percent'), { target: { value: '12' } });
    fireEvent.change(material, { target: { value: 'textile_polyester' } });
    expect((screen.getByLabelText('HSN code') as HTMLInputElement).value).toBe('99999999');
    expect((screen.getByLabelText('GST rate percent') as HTMLInputElement).value).toBe('12');
    expect(screen.getByText('HSN: manual override')).toBeTruthy();
    expect(screen.getByText('GST: manual override')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Reset to material defaults' }));
    expect((screen.getByLabelText('HSN code') as HTMLInputElement).value).toBe('42022290');
    expect((screen.getByLabelText('GST rate percent') as HTMLInputElement).value).toBe('18');
    expect(screen.getByText('HSN: default suggestion')).toBeTruthy();
    expect(screen.getByText('GST: default suggestion')).toBeTruthy();
  });

  it('loads and saves persisted material, HSN and GST overrides', async () => {
    mocks.updateProduct.mockResolvedValue(product);
    renderEditor({
      primaryMaterial: 'cotton',
      hsnCode: '99999999',
      gstRatePercent: 12,
    });

    expect(
      (screen.getByRole('combobox', { name: 'Primary material' }) as HTMLSelectElement).value,
    ).toBe('cotton');
    expect((screen.getByLabelText('HSN code') as HTMLInputElement).value).toBe('99999999');
    expect((screen.getByLabelText('GST rate percent') as HTMLInputElement).value).toBe('12');
    expect(screen.getByText('HSN: manual override')).toBeTruthy();
    expect(screen.getByText('GST: manual override')).toBeTruthy();

    const saveButtons = screen.getAllByRole('button', { name: 'Save changes' });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    expect(mocks.updateProduct).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({
        primaryMaterial: 'cotton',
        hsnCode: '99999999',
        gstRatePercent: 12,
      }),
    );
  });
});
