// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./api', () => ({
  joinWaitlist: vi.fn(),
}));

import { joinWaitlist } from './api';
import WaitlistForm from './WaitlistForm';

const joinWaitlistMock = vi.mocked(joinWaitlist);

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe('WaitlistForm', () => {
  it('asks for an email or WhatsApp number when both are empty', async () => {
    render(<WaitlistForm />);

    fireEvent.click(screen.getByRole('button', { name: 'Join the waitlist' }));

    expect((await screen.findByRole('status')).textContent).toBe(
      'Please add an email or a WhatsApp number.',
    );
    expect(joinWaitlistMock).not.toHaveBeenCalled();
  });

  it('shows a message for a wrong email', () => {
    render(<WaitlistForm />);

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'not-an-email' } });
    fireEvent.click(screen.getByRole('button', { name: 'Join the waitlist' }));

    expect(screen.getByRole('status').textContent).toBe('Please check the email address.');
    expect(joinWaitlistMock).not.toHaveBeenCalled();
  });

  it('shows a message for a short WhatsApp number', () => {
    render(<WaitlistForm />);

    fireEvent.change(screen.getByLabelText('WhatsApp number'), { target: { value: '12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Join the waitlist' }));

    expect(screen.getByRole('status').textContent).toBe(
      'Please check the number. It needs at least 10 digits.',
    );
    expect(joinWaitlistMock).not.toHaveBeenCalled();
  });

  it('submits the trimmed values and shows the thank-you message after saving', async () => {
    let resolveRequest: () => void = () => {};
    joinWaitlistMock.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveRequest = () => resolve();
      }),
    );

    render(<WaitlistForm />);
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: '  jane@example.com ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Join the waitlist' }));

    expect(joinWaitlistMock).toHaveBeenCalledWith({
      email: 'jane@example.com',
      whatsapp: '',
    });
    expect(screen.queryByText('Thank you. You are on the list.')).toBeNull();

    resolveRequest();

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe('Thank you. You are on the list.'),
    );
  });

  it('does not show the thank-you message when saving fails', async () => {
    joinWaitlistMock.mockRejectedValue(new Error('nope'));

    render(<WaitlistForm />);
    fireEvent.change(screen.getByLabelText('WhatsApp number'), {
      target: { value: '9876543210' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Join the waitlist' }));

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe(
        'Something went wrong. Please try again.',
      ),
    );
    expect(screen.queryByText('Thank you. You are on the list.')).toBeNull();
  });
});
