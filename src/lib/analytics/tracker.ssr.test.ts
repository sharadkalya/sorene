import { describe, expect, it } from 'vitest';
import { AnalyticsTracker } from './tracker';

describe('AnalyticsTracker on the server', () => {
  it('is a no-op when window is unavailable', () => {
    const tracker = new AnalyticsTracker();

    expect(
      tracker.track('view_item', {
        item_id: 'the-arch-bag',
        item_name: 'The Arch Bag',
        price: 5000,
        currency: 'INR',
      }),
    ).toBeUndefined();
  });
});
