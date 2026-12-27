// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { AnalyticsTracker } from './tracker';

const tracker = new AnalyticsTracker();

function dataLayer(): Record<string, unknown>[] {
  return (window as unknown as { dataLayer: Record<string, unknown>[] }).dataLayer;
}

beforeEach(() => {
  (window as unknown as { dataLayer?: unknown }).dataLayer = [];
  window.sessionStorage.clear();
  window.history.replaceState({}, '', '/shop/products/the-arch-bag');
});

describe('AnalyticsTracker', () => {
  it('clears ecommerce and pushes GA4 view_item with metadata', () => {
    const eventId = tracker.track('view_item', {
      item_id: 'the-arch-bag',
      item_name: 'The Arch Bag',
      price: 5000,
      currency: 'INR',
      category: 'Tote Bags',
      variant: 'Taupe',
    });

    expect(eventId).toBeUndefined();
    expect(dataLayer()).toHaveLength(2);
    expect(dataLayer()[0]).toEqual({ ecommerce: null });

    const event = dataLayer()[1];
    expect(event.event).toBe('view_item');
    expect(event.page_path).toBe('/shop/products/the-arch-bag');
    expect(typeof event.timestamp).toBe('string');
    expect(['local', 'staging', 'production']).toContain(event.environment);
    expect(event.ecommerce).toEqual({
      currency: 'INR',
      value: 5000,
      items: [
        {
          item_id: 'the-arch-bag',
          item_name: 'The Arch Bag',
          price: 5000,
          quantity: 1,
          item_category: 'Tote Bags',
          item_variant: 'Taupe',
        },
      ],
    });
  });

  it('generates an event_id for high-value events', () => {
    const first = tracker.track('begin_checkout', {
      value: 5000,
      currency: 'INR',
      items: [{ item_id: 'the-arch-bag', item_name: 'The Arch Bag', price: 5000, quantity: 1 }],
    });
    const second = tracker.track('begin_checkout', {
      value: 5000,
      currency: 'INR',
      items: [{ item_id: 'the-arch-bag', item_name: 'The Arch Bag', price: 5000, quantity: 1 }],
    });

    expect(first).toBeTruthy();
    expect(second).toBeTruthy();
    expect(first).not.toBe(second);
    expect(dataLayer()[1].event_id).toBe(first);
  });

  it('keeps waitlist payloads free of raw contact details', () => {
    tracker.track('join_waitlist', {
      method: 'both',
      has_email: true,
      has_whatsapp: true,
    });

    const event = dataLayer()[0];
    expect(event.method).toBe('both');
    expect(event.has_email).toBe(true);
    expect(event.has_whatsapp).toBe(true);
    expect(event.event_id).toBeTruthy();
    expect(JSON.stringify(event)).not.toContain('@');
    expect(JSON.stringify(event)).not.toContain('9876543210');
  });

  it('fires purchase only once per transaction id', () => {
    const payload = {
      transaction_id: 'SR-20261227-0001',
      value: 480,
      currency: 'INR' as const,
      items: [{ item_id: 'sling', item_name: 'Sling', price: 240, quantity: 2 }],
    };

    const first = tracker.trackPurchase(payload);
    const second = tracker.trackPurchase(payload);

    expect(first).toBeTruthy();
    expect(second).toBeUndefined();
    expect(dataLayer()).toHaveLength(2);
    expect(dataLayer()[1].event).toBe('purchase');
    expect(dataLayer()[1].ecommerce).toMatchObject({
      transaction_id: 'SR-20261227-0001',
      value: 480,
      currency: 'INR',
    });
  });

  it('pushes custom events with metadata and no ecommerce clear', () => {
    tracker.track('bag_hint_reveal', {
      bag_type: 'Tote',
      bag_colour: 'Cherry',
      bag_cord: 'cherry',
    });

    expect(dataLayer()).toHaveLength(1);
    expect(dataLayer()[0]).toMatchObject({
      event: 'bag_hint_reveal',
      bag_type: 'Tote',
      bag_colour: 'Cherry',
      bag_cord: 'cherry',
    });
    expect(dataLayer()[0].timestamp).toBeTruthy();
  });
});
