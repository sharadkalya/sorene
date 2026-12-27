import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '@/backend/errors';

vi.mock('@/backend/features/contact/contact.service', () => ({
  submitContactMessage: vi.fn(),
}));

import { submitContactMessage } from '@/backend/features/contact/contact.service';
import { POST } from './route';

const submitContactMessageMock = vi.mocked(submitContactMessage);

function contactRequest(body: unknown, ip: string): NextRequest {
  return new NextRequest('http://localhost/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('POST /api/contact', () => {
  it('submits the contact message and returns success', async () => {
    submitContactMessageMock.mockResolvedValue({
      message: 'Thank you for contacting SORvÈNE. We will get back to you soon.',
    });

    const response = await POST(
      contactRequest(
        {
          name: 'Jane Doe',
          email: 'jane@example.com',
          message: 'I have a question about my order.',
        },
        '198.51.100.10',
      ),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      success: true,
      message: 'Thank you for contacting SORvÈNE. We will get back to you soon.',
    });
    expect(submitContactMessageMock).toHaveBeenCalledWith({
      name: 'Jane Doe',
      email: 'jane@example.com',
      message: 'I have a question about my order.',
    });
  });

  it('returns 400 for validation errors', async () => {
    submitContactMessageMock.mockRejectedValue(new AppError('VALIDATION_ERROR', 'Invalid input.'));

    const response = await POST(contactRequest({ name: '' }, '198.51.100.11'));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatchObject({ code: 'VALIDATION_ERROR', message: 'Invalid input.' });
  });

  it('returns 400 for malformed JSON bodies', async () => {
    const response = await POST(contactRequest('{bad', '198.51.100.12'));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(submitContactMessageMock).not.toHaveBeenCalled();
  });

  it('rate limits repeated requests', async () => {
    submitContactMessageMock.mockResolvedValue({ message: 'ok' });
    const ip = '198.51.100.13';

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await POST(contactRequest({ name: 'Jane', message: 'Question' }, ip));
      expect(response.status).toBe(200);
    }

    const limited = await POST(contactRequest({ name: 'Jane', message: 'Question' }, ip));
    expect(limited.status).toBe(429);
  });
});
