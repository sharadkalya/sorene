import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '@/backend/errors';

vi.mock('@/backend/features/subscribers/subscriber.service', () => ({
  joinWaitlist: vi.fn(),
}));

import { joinWaitlist } from '@/backend/features/subscribers/subscriber.service';
import { POST } from './route';

const joinWaitlistMock = vi.mocked(joinWaitlist);

function waitlistRequest(body: unknown, ip: string): NextRequest {
  return new NextRequest('http://localhost/api/waitlist', {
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

describe('POST /api/waitlist', () => {
  it('saves the signup and returns success', async () => {
    joinWaitlistMock.mockResolvedValue({ saved: true });

    const response = await POST(
      waitlistRequest({ email: 'jane@example.com', whatsapp: '' }, '198.51.100.20'),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ success: true, saved: true });
    expect(joinWaitlistMock).toHaveBeenCalledWith({
      email: 'jane@example.com',
      whatsapp: '',
    });
  });

  it('returns 400 for validation errors', async () => {
    joinWaitlistMock.mockRejectedValue(new AppError('VALIDATION_ERROR', 'Invalid input.'));

    const response = await POST(waitlistRequest({}, '198.51.100.21'));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatchObject({ code: 'VALIDATION_ERROR', message: 'Invalid input.' });
  });

  it('returns 400 for malformed JSON bodies', async () => {
    const response = await POST(waitlistRequest('{bad', '198.51.100.22'));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(joinWaitlistMock).not.toHaveBeenCalled();
  });

  it('rate limits repeated requests', async () => {
    joinWaitlistMock.mockResolvedValue({ saved: true });
    const ip = '198.51.100.23';

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await POST(waitlistRequest({ email: 'jane@example.com' }, ip));
      expect(response.status).toBe(200);
    }

    const limited = await POST(waitlistRequest({ email: 'jane@example.com' }, ip));
    expect(limited.status).toBe(429);
  });
});
