import WaitlistForm from '../WaitlistForm';
import { LAUNCHED } from '../bags';
import { DISPLAY_HEADING_CLASS } from './content';

export default function WaitlistSection() {
  return (
    <section
      id="waitlist"
      className="mx-5 flex scroll-mt-16 flex-col items-center gap-10 border-t border-base-content/10 py-20 text-center md:mx-14 md:scroll-mt-24 md:py-36"
    >
      <div className="flex flex-col items-center gap-4">
        <h2 className={DISPLAY_HEADING_CLASS}>
          {LAUNCHED ? 'Hear about new bags first' : 'Join the waitlist'}
        </h2>
        <p className="text-lg text-balance">Leave an email, a WhatsApp number, or both.</p>
      </div>
      <WaitlistForm />
    </section>
  );
}
