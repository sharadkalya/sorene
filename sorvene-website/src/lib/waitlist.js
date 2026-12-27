// TODO: point this at the real waitlist service. It must save the entry and
// answer with a 2xx status. Until it does, the form shows an error, so nobody
// is told they are on the list when nothing was saved.
const WAITLIST_ENDPOINT = "/api/waitlist";

export async function joinWaitlist({ email, whatsapp }) {
  const res = await fetch(WAITLIST_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, whatsapp }),
  });
  if (!res.ok) throw new Error(`Waitlist request failed: ${res.status}`);
}
