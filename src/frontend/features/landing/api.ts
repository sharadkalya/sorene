export interface JoinWaitlistInput {
  email: string;
  whatsapp: string;
}

interface WaitlistApiResponse {
  success?: boolean;
  error?: { message?: string };
}

/** Save a landing-page waitlist signup through the public API. */
export async function joinWaitlist(input: JoinWaitlistInput): Promise<void> {
  const response = await fetch('/api/waitlist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  let data: WaitlistApiResponse = {};
  try {
    data = (await response.json()) as WaitlistApiResponse;
  } catch {
    data = {};
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.error?.message || 'Something went wrong. Please try again.');
  }
}
