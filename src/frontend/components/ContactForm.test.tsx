// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/frontend/features/storefront/api', () => ({
  submitContactMessage: vi.fn(),
}));

import { submitContactMessage } from '@/frontend/features/storefront/api';
import ContactForm from './ContactForm';

const submitContactMessageMock = vi.mocked(submitContactMessage);

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

function fillForm(name = 'Jane Doe', email = 'jane@example.com', message = 'I have a question about my order.') {
  fireEvent.change(screen.getByLabelText('Your Name'), { target: { value: name } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: message } });
}

describe('ContactForm', () => {
  it('validates fields before submitting', async () => {
    render(<ContactForm />);

    fireEvent.click(screen.getByRole('button', { name: 'Send Message' }));

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Name must be at least 2 characters',
    );
    expect(submitContactMessageMock).not.toHaveBeenCalled();
  });

  it('shows loading, success and resets the form', async () => {
    let resolveRequest: (value: { message: string }) => void = () => {};
    submitContactMessageMock.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );
    render(<ContactForm />);
    fillForm();

    fireEvent.click(screen.getByRole('button', { name: 'Send Message' }));

    expect(await screen.findByRole('button', { name: /Sending/ })).toHaveProperty('disabled', true);
    resolveRequest({ message: 'Thank you for contacting SORvÈNE.' });

    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Thank you for contacting SORvÈNE.'));
    expect(screen.getByLabelText('Your Name')).toHaveProperty('value', '');
  });

  it('shows the error from a failed submission', async () => {
    submitContactMessageMock.mockRejectedValue(new Error('We could not send your message.'));
    render(<ContactForm />);
    fillForm();

    fireEvent.click(screen.getByRole('button', { name: 'Send Message' }));

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe('We could not send your message.'),
    );
  });
});
