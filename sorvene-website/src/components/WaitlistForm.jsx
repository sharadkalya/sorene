import { useState } from "react";
import { joinWaitlist } from "../lib/waitlist";
import { LAUNCHED } from "../data/bags";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[+\d][\d\s-]*$/;

function check(email, whatsapp) {
  const digits = whatsapp.replace(/\D/g, "");
  if (!email && !whatsapp) return "Please add an email or a WhatsApp number.";
  if (email && !EMAIL.test(email)) return "Please check the email address.";
  if (whatsapp && (!PHONE.test(whatsapp) || digits.length < 10 || digits.length > 15))
    return "Please check the number. It needs at least 10 digits.";
  return "";
}

const field =
  "input h-[54px] w-full border-0 bg-base-100 px-0 text-lg shadow-[inset_0_-1px_0_#bdb3ab] outline-none transition-shadow duration-300 hover:shadow-[inset_0_-1px_0_#36231a] focus:shadow-[inset_0_-2px_0_#36231a] focus:outline-none";

export default function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [hint, setHint] = useState("");
  const [state, setState] = useState("idle"); // idle | sending | done

  async function onSubmit(e) {
    e.preventDefault();
    const mail = email.trim();
    const phone = whatsapp.trim();
    const problem = check(mail, phone);
    setHint(problem);
    if (problem) return;
    setState("sending");
    try {
      await joinWaitlist({ email: mail, whatsapp: phone });
      setState("done");
    } catch {
      setState("idle");
      setHint("Something went wrong. Please try again.");
    }
  }

  if (state === "done")
    return <p role="status" className="mt-13 font-serif text-3xl">Thank you. You are on the list.</p>;

  return (
    <form noValidate onSubmit={onSubmit} className="mt-13 flex w-full max-w-[760px] flex-col items-center">
      <div className="grid w-full gap-6 text-left md:grid-cols-2 md:gap-12">
        <label className="block text-[15px]">
          Email
          <input type="email" name="email" autoComplete="email" value={email}
            onChange={(e) => { setEmail(e.target.value); setHint(""); }} className={field} />
        </label>
        <label className="block text-[15px]">
          WhatsApp number
          <input type="tel" name="whatsapp" inputMode="tel" autoComplete="tel" value={whatsapp}
            onChange={(e) => { setWhatsapp(e.target.value); setHint(""); }} className={field} />
        </label>
      </div>
      <p role="status" className="mt-3.5 min-h-[26px]">{hint}</p>
      <button type="submit" disabled={state === "sending"}
        className="btn btn-primary mt-3.5 h-[54px] px-11 text-base font-normal hover:border-secondary hover:bg-secondary">
        {LAUNCHED ? "Keep me posted" : "Join the waitlist"}
      </button>
    </form>
  );
}
