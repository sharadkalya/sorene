import { afterEach, describe, expect, it, vi } from 'vitest';
import { submitContactMessage } from './api';

function mockFetch(response: { ok: boolean; status?: number; json: () => Promise<unknown> }) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: response.ok,
    status: response.status ?? 200,
    json: response.json,
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('submitContactMessage', () => {
  it('posts the message and returns the server message', async () => {
    const fetchMock = mockFetch({
      ok: true,
      json: async () => ({ success: true, message: 'Thank you for contacting SORvÈNE.' }),
    });

    const result = await submitContactMessage({
      name: 'Jane Doe',
      email: 'jane@example.com',
      message: 'I have a question about my order.',
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Jane Doe',
        email: 'jane@example.com',
        message: 'I have a question about my order.',
      }),
    });
    expect(result.message).toBe('Thank you for contacting SORvÈNE.');
  });

  it('throws the server error message for failed responses', async () => {
    mockFetch({
      ok: false,
      status: 400,
      json: async () => ({ success: false, error: { message: 'Please provide a valid email address' } }),
    });

    await expect(
      submitContactMessage({ name: 'Jane', email: 'bad', message: 'Question message' }),
    ).rejects.toThrow('Please provide a valid email address');
  });

  it('falls back to a generic error for malformed responses', async () => {
    mockFetch({
      ok: false,
      status: 500,
      json: async () => {
        throw new Error('not json');
      },
    });

    await expect(
      submitContactMessage({ name: 'Jane', email: 'jane@example.com', message: 'Question message' }),
    ).rejects.toThrow('We could not send your message. Please try again.');
  });
});
