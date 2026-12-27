// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import BagPouch from './BagPouch';
import type { Bag } from './bags';

afterEach(cleanup);

const soonBag: Bag = {
  type: 'Tote',
  colour: 'Cherry',
  cord: 'cherry',
  status: 'soon',
  photo: '',
  link: '',
};

describe('BagPouch', () => {
  it('toggles the pouch and reveals its full name when tapped', () => {
    render(
      <ul>
        <BagPouch bag={soonBag} />
      </ul>,
    );

    const button = screen.getByRole('button', { name: 'Tote' });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('status').textContent).toBe('Tote');

    fireEvent.click(button);

    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('status').textContent).toBe('Tote, cherry');
    expect(screen.queryByRole('link', { name: /View Tote/ })).toBeNull();
  });

  it('shows the photo and view link for an available bag', () => {
    render(
      <ul>
        <BagPouch
          bag={{
            ...soonBag,
            status: 'available',
            photo: '/images/bag.jpg',
            link: 'https://example.com/bag',
          }}
        />
      </ul>,
    );

    const button = screen.getByRole('button', { name: 'Tote' });
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('status').textContent).toBe('Tote, cherry');

    const link = screen.getByRole('link', { name: 'View Tote, cherry' });
    expect(link.getAttribute('href')).toBe('https://example.com/bag');
  });
});
