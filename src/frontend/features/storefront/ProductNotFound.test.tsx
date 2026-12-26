// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import ProductNotFound from './ProductNotFound';

afterEach(cleanup);

describe('ProductNotFound', () => {
  it('shows the message and links to shop all', () => {
    render(<ProductNotFound />);

    expect(
      screen.getByText("Oops! You've wandered into another universe. Let's bring you back."),
    ).toBeTruthy();

    const link = screen.getByRole('link', { name: 'Shop All' });
    expect(link.getAttribute('href')).toBe('/shop');
  });
});
