// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  refresh: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));

import SubscribersTable from './SubscribersTable';

const subscribers = [
  {
    id: 's1',
    name: 'Jane Doe',
    email: 'jane@example.com',
    whatsapp: '',
    count: 2,
    discountCode: 'SORVENE-ABC123',
    createdAt: '2026-10-18T09:07:39.690Z',
    updatedAt: '2026-10-19T09:07:39.690Z',
  },
  {
    id: 's2',
    name: '',
    email: '',
    whatsapp: '+91 98765 43210',
    count: 1,
    discountCode: '',
    createdAt: '2026-12-29T16:10:01.833Z',
    updatedAt: '2026-12-29T16:10:01.833Z',
  },
];

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe('SubscribersTable', () => {
  it('shows both subscribers and waitlist signups', () => {
    render(<SubscribersTable subscribers={subscribers} />);

    expect(screen.getByText('Subscribers & Waitlist')).toBeTruthy();
    expect(screen.getByText('Jane Doe')).toBeTruthy();
    expect(screen.getByText('jane@example.com')).toBeTruthy();
    expect(screen.getByText('SORVENE-ABC123')).toBeTruthy();
    expect(screen.getByText('+91 98765 43210')).toBeTruthy();
    expect(screen.getByText('Total signups: 2')).toBeTruthy();
  });

  it('refreshes the server list when clicked', () => {
    render(<SubscribersTable subscribers={subscribers} />);

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));

    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it('shows an empty state when there are no signups', () => {
    render(<SubscribersTable subscribers={[]} />);

    expect(screen.getByText('No Signups Yet')).toBeTruthy();
    expect(screen.getByText('Total signups: 0')).toBeTruthy();
  });
});
