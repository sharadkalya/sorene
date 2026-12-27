'use client';

import { useId, useState, type FormEvent } from 'react';
import { validateWaitlistFields } from '@/common/waitlist';
import Button from '@/frontend/components/Button';
import TextInput from '@/frontend/components/TextInput';
import { useAnalytics } from '@/lib/analytics/useAnalytics';
import { joinWaitlist } from './api';
import { LAUNCHED } from './bags';

type SubmitState = 'idle' | 'sending' | 'done';

export default function WaitlistForm() {
  const { trackJoinWaitlist } = useAnalytics();
  const id = useId();
  const emailId = `${id}-email`;
  const whatsappId = `${id}-whatsapp`;
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [hint, setHint] = useState('');
  const [state, setState] = useState<SubmitState>('idle');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const mail = email.trim();
    const phone = whatsapp.trim();
    const problem = validateWaitlistFields(mail, phone);
    setHint(problem);
    if (problem) return;

    setState('sending');
    try {
      await joinWaitlist({ email: mail, whatsapp: phone });
      const hasEmail = Boolean(mail);
      const hasWhatsapp = Boolean(phone);
      trackJoinWaitlist({
        method: hasEmail && hasWhatsapp ? 'both' : hasEmail ? 'email' : 'whatsapp',
        has_email: hasEmail,
        has_whatsapp: hasWhatsapp,
      });
      setState('done');
    } catch {
      setState('idle');
      setHint('Something went wrong. Please try again.');
    }
  }

  if (state === 'done') {
    return (
      <p role="status" className="font-serif text-3xl">
        Thank you. You are on the list.
      </p>
    );
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex w-full max-w-3xl flex-col items-center gap-4"
    >
      <div className="grid w-full gap-6 text-left md:grid-cols-2 md:gap-12">
        <div className="flex flex-col gap-2">
          <label htmlFor={emailId} className="text-sm font-medium">
            Email
          </label>
          <TextInput
            id={emailId}
            type="email"
            name="email"
            autoComplete="email"
            variant="underline"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setHint('');
            }}
            disabled={state === 'sending'}
            className="disabled:opacity-50"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={whatsappId} className="text-sm font-medium">
            WhatsApp number
          </label>
          <TextInput
            id={whatsappId}
            type="tel"
            name="whatsapp"
            inputMode="tel"
            autoComplete="tel"
            variant="underline"
            value={whatsapp}
            onChange={(event) => {
              setWhatsapp(event.target.value);
              setHint('');
            }}
            disabled={state === 'sending'}
            className="disabled:opacity-50"
          />
        </div>
      </div>
      <p role="status" className="min-h-6 text-sm">
        {hint}
      </p>
      <Button
        type="submit"
        variant="primary"
        disabled={state === 'sending'}
        aria-busy={state === 'sending'}
        className="h-14 rounded-none px-10"
      >
        {LAUNCHED ? 'Keep me posted' : 'Join the waitlist'}
      </Button>
    </form>
  );
}
