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
  color: null,
  stockQuantity: 5,
  createdAt: '',
  updatedAt: '',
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

function renderEditor(overrides: Partial<AdminProductRecord> = {}) {
  const view = render(
    <ProductEditor product={{ ...product, ...overrides }} categories={[category]} collections={[]} />,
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

    expect(
      screen.getByRole('button', { name: 'Categories & collections' }).getAttribute('aria-current'),
    ).toBe('location');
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

    const status = screen.getByRole('combobox') as HTMLSelectElement;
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
});
