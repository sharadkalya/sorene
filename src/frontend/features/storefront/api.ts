export interface ContactMessageInput {
  name: string;
  email: string;
  message: string;
}

export interface ContactMessageResult {
  message: string;
}

interface ContactApiResponse {
  success?: boolean;
  message?: string;
  error?: { message?: string };
}

/** Send a contact form message through the public contact endpoint. */
export async function submitContactMessage(input: ContactMessageInput): Promise<ContactMessageResult> {
  const response = await fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  let data: ContactApiResponse = {};
  try {
    data = (await response.json()) as ContactApiResponse;
  } catch {
    data = {};
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.error?.message || 'We could not send your message. Please try again.');
  }

  return {
    message: data.message || 'Thank you for contacting SORvÈNE. We will get back to you soon.',
  };
}
