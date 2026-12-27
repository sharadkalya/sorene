# Build the SORvÈNE landing page and About us page

Add two pages to this React project using Tailwind CSS and daisyUI. The finished code is below. Create each file at the path shown and use the code as it is. Do not redesign it, simplify it or rewrite the text.

## Setup

1. This code is for React 18 or later, Tailwind CSS 4 and daisyUI 5. If this project has older versions, tell me before changing anything.
2. If daisyUI is missing, run `npm install -D daisyui@5`.
3. `src/sorvene.css` holds the fonts, colours and animations. If the project already has a main Tailwind stylesheet, merge this into it. Do not import Tailwind twice, and keep the existing daisyUI themes if other pages use them.
4. Copy the images from `public/images` in the zip to this project's `public/images`.
5. Add the routes: `/` shows `HomePage` and `/about` shows `AboutPage`. Use this project's own router. In Next.js App Router, add `"use client"` to the top of SiteHeader, BagPouch and WaitlistForm.
6. If the project uses client-side routing, change the internal links to its Link component. `/#bags` and `/#waitlist` must still scroll to those sections when opened from the About us page.

## Connect the waitlist

`src/lib/waitlist.js` sends `{ email, whatsapp }` to `/api/waitlist`. That address does not exist yet. Ask me where entries should be saved, then build it. Check the values on the server too. Never show the thank-you message unless the entry was saved.

## Rules to keep

- Page background is pure white, `#FFFFFF`. Text is `#36231A`.
- Brand name is always written SORvÈNE, in Cormorant Garamond. Headlines use Cormorant Garamond and small text uses Hanken Grotesk.
- The header stays fixed at the top on both pages.
- The About us page has no images, no columns and no dividing lines between its sections. Its text must stay word for word.
- Do not use the words vegan, suede, leather, direct or customer. Say "premium material".
- Do not add prices or a location.
- Do not show or link any bag photo while its status is "soon". Keep the `photos-for-launch` folder out of `public` until launch.
- Email and WhatsApp are separate boxes. Either one is enough.

## Launch day

Only `src/data/bags.js` changes. Set `LAUNCHED` to `true`. For each bag on sale, add its `photo` and `link` and set `status` to `"available"`.

## Check when finished

- Both pages work at 390, 768 and 1440 pixels wide with no sideways scrolling.
- The landing page header is white text over the photo, then dark text on white after scrolling.
- Touching a pouch makes it sway and a small "Soon" card rises from it.
- The form shows a message for an empty form, a wrong email and a short number.

## Code

### `src/sorvene.css`

```css
@import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500&family=Hanken+Grotesk:wght@300..500&display=swap");
@import "tailwindcss";

@plugin "daisyui" {
  themes: false;
}

@plugin "daisyui/theme" {
  name: "sorvene";
  default: true;
  color-scheme: light;
  --color-base-100: #ffffff;
  --color-base-200: #ffffff;
  --color-base-300: #ddd6d0;
  --color-base-content: #36231a;
  --color-primary: #36231a;
  --color-primary-content: #ffffff;
  --color-secondary: #653823;
  --color-secondary-content: #ffffff;
  --color-accent: #653823;
  --color-accent-content: #ffffff;
  --color-neutral: #36231a;
  --color-neutral-content: #ffffff;
  --radius-selector: 0rem;
  --radius-field: 0rem;
  --radius-box: 0rem;
  --border: 1px;
  --depth: 0;
  --noise: 0;
}

@theme {
  --font-serif: "Cormorant Garamond", serif;
  --font-sans: "Hanken Grotesk", sans-serif;
}

@layer base {
  html { scroll-behavior: smooth; }
  body { background: #ffffff; }
}

/* Slow hero settle */
@keyframes settle { from { transform: scale(1.07); } to { transform: none; } }
.hero-photo { animation: settle 14s cubic-bezier(0.2, 0.6, 0.2, 1) both; }

/* Pouches: press, sway, and the small "Soon" card that rises from the neck */
.pouch { transform-origin: 50% 100%; transition: transform 1.4s cubic-bezier(0.5, 0, 0.2, 1), opacity 1.1s ease 0.25s; }
.bag:not(.is-open) .bag-tap:hover .pouch { transform: translateY(-7px); transition-duration: 0.6s; }
.bag .bag-tap:active .pouch { transform: scale(0.93, 0.9); transition: transform 0.12s ease-out; }
.bag.is-open:not(.is-available) .pouch { animation: sway 1.3s cubic-bezier(0.3, 0.6, 0.3, 1) both; }
.bag.is-open.is-available .pouch { transform: translateY(46%); opacity: 0; }
@keyframes sway {
  0% { transform: scale(1.04, 0.92); }
  22% { transform: scale(0.98, 1.04) rotate(-3deg); }
  45% { transform: rotate(2.2deg); }
  68% { transform: rotate(-1.1deg); }
  100% { transform: none; }
}
.soon-card { transform: translate(-50%, 0); opacity: 0; transition: transform 0.7s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.2s ease 0.45s; }
.bag.is-open .soon-card { transform: translate(-50%, -56%); opacity: 1; transition: transform 1.1s cubic-bezier(0.2, 0.8, 0.2, 1) 0.28s, opacity 0.15s ease 0.28s; }
.bag-photo { opacity: 0; transition: opacity 1.4s ease; }
.bag.is-open .bag-photo { opacity: 1; transition-delay: 0.45s; }

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .hero-photo, .pouch, .bag.is-open .pouch, .soon-card, .bag-photo { animation: none !important; transition: none !important; }
}
```

### `src/data/bags.js`

```js
// Set to true on launch day. It switches the headlines, buttons and menu wording.
export const LAUNCHED = false;

export const SHOP_URL = "https://www.sorvenestudio.com/shop";

// One row per bag.
// To put a bag on sale: add its photo to public/images, fill in `photo` and `link`,
// and change `status` to "available". Until then, only the pouch is shown.
export const BAGS = [
  { type: "Laptop bag", colour: "Taupe", cord: "taupe", status: "soon", photo: "", link: "" },
  { type: "Sling", colour: "Olive", cord: "olive", status: "soon", photo: "", link: "" },
  { type: "Shoulder bag", colour: "Cherry", cord: "cherry", status: "soon", photo: "", link: "" },
  { type: "Laptop bag", colour: "Black", cord: "black", status: "soon", photo: "", link: "" },
  { type: "Tote", colour: "Dark blue", cord: "blue", status: "soon", photo: "", link: "" },
  { type: "Shoulder bag", colour: "Tan", cord: "tan", status: "soon", photo: "", link: "" },
  { type: "Sling", colour: "Light brown", cord: "lightbrown", status: "soon", photo: "", link: "" },
  { type: "Tote", colour: "Cherry", cord: "cherry", status: "soon", photo: "", link: "" },
  { type: "Laptop bag", colour: "Dark brown", cord: "darkbrown", status: "soon", photo: "", link: "" },
  { type: "Shoulder bag", colour: "Black", cord: "black", status: "soon", photo: "", link: "" },
  { type: "Tote", colour: "Dark brown", cord: "darkbrown", status: "soon", photo: "", link: "" },
];
```

### `src/lib/waitlist.js`

```js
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
```

### `src/components/BrandName.jsx`

```jsx
export default function BrandName({ className = "" }) {
  return <span className={`font-serif font-medium tracking-[0.05em] ${className}`}>SORvÈNE</span>;
}
```

### `src/components/SiteHeader.jsx`

```jsx
import { useEffect, useState } from "react";
import BrandName from "./BrandName";
import { LAUNCHED, SHOP_URL } from "../data/bags";

// `overlay` places the header over the hero photo: white text at the top of the
// page, then dark text on white once the page is scrolled.
export default function SiteHeader({ overlay = false, current = "" }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const tone = overlay && !scrolled ? "bg-transparent text-white" : "bg-base-100 text-base-content";
  const line = scrolled ? "shadow-[0_1px_0_#e6e0db]" : "shadow-none";
  const pull = overlay ? "-mb-[68px] md:-mb-24" : "";

  return (
    <header
      className={`navbar sticky top-0 z-50 h-[68px] min-h-0 px-[18px] py-0 transition-[background-color,box-shadow] duration-500 md:h-24 md:px-14 ${tone} ${line} ${pull}`}
    >
      <nav aria-label="Main" className="navbar-start gap-8">
        <a href="/#bags" className="link link-hover leading-[44px]">Bags</a>
        <a
          href="/about"
          aria-current={current === "about" ? "page" : undefined}
          className={`link hidden leading-[44px] underline-offset-[6px] md:inline ${current === "about" ? "" : "link-hover"}`}
        >
          About
        </a>
      </nav>
      <a href="/" className="navbar-center leading-none" aria-label="SORvÈNE, home">
        <BrandName className="text-[30px] md:text-[42px]" />
      </a>
      <div className="navbar-end">
        <a href={LAUNCHED ? SHOP_URL : "/#waitlist"} className="link link-hover leading-[44px]">
          {LAUNCHED ? "Shop" : "Waitlist"}
        </a>
      </div>
    </header>
  );
}
```

### `src/components/SiteFooter.jsx`

```jsx
import BrandName from "./BrandName";

export default function SiteFooter() {
  return (
    <footer className="flex flex-col items-center justify-between gap-2 border-t border-base-300 px-5 pt-6 pb-8 md:mx-14 md:flex-row md:gap-8 md:px-0 md:pt-7 md:pb-9">
      <BrandName className="text-[26px]" />
      <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-8 leading-[44px]">
        <a className="link link-hover" href="https://www.instagram.com/sorvenestudio">Instagram</a>
        <a className="link link-hover" href="https://pin.it/XHAUaCqAA">Pinterest</a>
        <a className="link link-hover" href="mailto:hello@sorvene.in">hello@sorvene.in</a>
      </nav>
      <span>© {new Date().getFullYear()}</span>
    </footer>
  );
}
```

### `src/components/BagPouch.jsx`

```jsx
import { useState } from "react";

export default function BagPouch({ bag }) {
  const available = bag.status === "available" && Boolean(bag.photo);
  const [open, setOpen] = useState(available);
  const fullName = `${bag.type}, ${bag.colour.toLowerCase()}`;

  return (
    <li className={`bag flex w-1/2 flex-col items-center gap-4 md:w-[260px] ${open ? "is-open" : ""} ${available ? "is-available" : ""}`}>
      <button
        type="button"
        aria-pressed={open}
        aria-label={bag.type}
        onClick={() => setOpen((v) => !v)}
        className={`bag-tap relative block aspect-[464/540] w-[84%] max-w-[210px] cursor-pointer ${available ? "overflow-hidden" : ""}`}
      >
        {available ? (
          <img src={bag.photo} alt="" className="bag-photo absolute bottom-0 left-0 aspect-[9/10] w-full object-contain" />
        ) : (
          <span
            aria-hidden="true"
            className="soon-card absolute top-[12%] left-1/2 h-[42%] w-[28%] border border-[#cfc5bc] bg-base-100 pt-[8%] text-center font-serif text-[21px] leading-none font-medium"
          >
            Soon
          </span>
        )}
        <img src={`/images/pouch-${bag.cord}.webp`} alt="" className="pouch absolute inset-0 size-full" />
      </button>
      <span className="text-center">
        <span role="status" className="block">{open ? fullName : bag.type}</span>
        {available && (
          <a href={bag.link} aria-label={`View ${fullName}`} className="mt-1.5 inline-block border-b border-current pb-0.5">
            View bag
          </a>
        )}
      </span>
    </li>
  );
}
```

### `src/components/WaitlistForm.jsx`

```jsx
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
```

### `src/pages/HomePage.jsx`

```jsx
import BagPouch from "../components/BagPouch";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";
import WaitlistForm from "../components/WaitlistForm";
import { BAGS, LAUNCHED } from "../data/bags";

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

const DETAILS = [
  ["Premium materials", "Chosen for how they feel, and how they hold their shape."],
  ["Limited batches", "A small number of every bag."],
  ["Made for every day", "For work, for evenings and for everything between."],
];

const h2 = "font-serif text-[42px] leading-[1.05] tracking-[-0.01em] text-balance md:text-[58px]";

export default function HomePage() {
  return (
    <div className="bg-base-100 font-sans text-base leading-[1.6] text-base-content">
      <SiteHeader overlay />
      <main>
        {/* Hero: text sits on the photo on desktop, and below it on phones */}
        <section className="relative md:h-[810px]">
          <div className="relative h-[520px] overflow-hidden md:absolute md:inset-0 md:h-full">
            <img
              src="/images/hero-street.jpg"
              alt="A woman in a long cream coat walking along a sunlit, tree-lined street"
              className="hero-photo size-full object-cover object-[78%_50%] md:object-[70%_60%]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(180deg,rgba(34,22,14,.58)_0,rgba(34,22,14,.34)_90px,rgba(34,22,14,0)_230px),linear-gradient(35deg,rgba(34,22,14,.5)_0,rgba(34,22,14,0)_48%)]"
            />
          </div>
          <div className="flex flex-col items-start gap-9 px-5 pt-9 md:absolute md:bottom-0 md:left-0 md:px-14 md:pt-0 md:pb-16 md:text-white">
            <h1 className="font-serif text-[52px] leading-[0.98] tracking-[-0.015em] whitespace-nowrap md:text-[clamp(52px,6.2vw,108px)]">
              Our first bags
              <br />
              {LAUNCHED ? "are here" : "are on their way"}
            </h1>
            <a href={LAUNCHED ? "#bags" : "#waitlist"} className="border-b border-current pb-[5px] text-[17px]">
              {LAUNCHED ? "See the bags" : "Join the waitlist"}
            </a>
          </div>
        </section>

        {/* Bags under wraps */}
        <section id="bags" className="px-3.5 pt-[88px] pb-[76px] text-center md:px-14 md:pt-[152px] md:pb-[136px]">
          <h2 className={h2}>{LAUNCHED ? "Now unveiled" : `${WORDS[BAGS.length] ?? BAGS.length} bags, coming soon`}</h2>
          <p className="mt-4 text-lg">{LAUNCHED ? "More to follow, one bag at a time." : "Touch one for a hint."}</p>
          <ul className="mx-auto mt-10 flex max-w-[1160px] flex-wrap justify-center gap-y-9 md:mt-[72px] md:gap-x-10 md:gap-y-16">
            {BAGS.map((bag) => (
              <BagPouch key={`${bag.type}-${bag.colour}`} bag={bag} />
            ))}
          </ul>
        </section>

        {/* Second image */}
        <section className="mb-[84px] h-[440px] overflow-hidden md:mb-[136px] md:h-[720px]">
          <img
            src="/images/pouch-close.jpg"
            alt="Close view of the pouch cord and gathered fabric"
            loading="lazy"
            className="size-full object-cover object-[74%_50%] md:object-[60%_40%]"
          />
        </section>

        {/* About, short */}
        <section className="mx-auto max-w-[1272px] px-5 pb-[84px] md:px-14 md:pb-36">
          <p className="max-w-[860px] font-serif text-[33px] leading-[1.14] tracking-[-0.005em] text-balance md:text-[50px]">
            <span className="font-medium tracking-[0.03em]">SORvÈNE</span> is a contemporary handbag label with a quiet point of view.
          </p>
          <div className="mt-11 grid gap-[30px] md:mt-[72px] md:grid-cols-3 md:gap-10">
            {DETAILS.map(([title, text]) => (
              <div key={title}>
                <h3 className="mb-2 font-serif text-[28px] leading-[1.2]">{title}</h3>
                <p className="max-w-[290px] text-balance">{text}</p>
              </div>
            ))}
          </div>
          <a href="/about" className="btn btn-outline btn-primary mt-16 h-[54px] px-11 text-base font-normal">
            Read our story
          </a>
        </section>

        {/* Waitlist */}
        <section
          id="waitlist"
          className="mx-5 flex flex-col items-center border-t border-base-300 py-[76px] text-center md:mx-14 md:py-[136px]"
        >
          <h2 className={h2}>{LAUNCHED ? "Hear about new bags first" : "Join the waitlist"}</h2>
          <p className="mt-4 text-lg text-balance">Leave an email, a WhatsApp number, or both.</p>
          <WaitlistForm />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
```

### `src/pages/AboutPage.jsx`

```jsx
import BrandName from "../components/BrandName";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";
import { LAUNCHED } from "../data/bags";

const body = "mx-auto max-w-[560px] text-[17px] leading-[1.75] text-balance";

function Chapter({ title, children }) {
  return (
    <section className="mt-[104px] md:mt-[148px]">
      <h2 className="font-serif text-[38px] leading-[1.06] tracking-[-0.01em] text-balance md:text-[54px]">{title}</h2>
      {children}
    </section>
  );
}

export default function AboutPage() {
  return (
    <div className="bg-base-100 font-sans text-base leading-[1.6] text-base-content">
      <SiteHeader current="about" />
      <main className="px-5 pt-[72px] text-center md:px-14 md:pt-32">
        <p className="mb-[26px]">
          About <BrandName className="text-[1.22em]" />
        </p>
        <h1 className="mx-auto max-w-[1180px] font-serif text-[46px] leading-[1.02] tracking-[-0.02em] text-balance md:text-[clamp(48px,6.6vw,112px)]">
          An expression of everyday elegance.
        </h1>

        <section className="mt-[104px] md:mt-[148px]">
          <p className="mx-auto max-w-[780px] font-serif text-[29px] leading-[1.2] tracking-[-0.005em] text-balance md:text-[42px]">
            <span className="font-medium tracking-[0.03em]">SORvÈNE</span> was created around a simple idea: the things we carry should feel as considered as the way we live.
          </p>
          <p className={`${body} mt-10`}>
            We believe a handbag is more than an accessory. It is part of your everyday rhythm — accompanying quiet mornings, long afternoons, spontaneous plans and everything in between.
          </p>
        </section>

        <Chapter title="Designed with intention.">
          <p className={`${body} mt-8`}>
            Our approach is rooted in thoughtful silhouettes, understated details and a balance between form and function. Each design is developed to feel distinctive without demanding attention.
          </p>
          <p className={`${body} mt-[22px]`}>
            From the shape of a handle to the placement of a detail, we believe the smallest decisions contribute to the overall experience of carrying a bag.
          </p>
        </Chapter>

        <Chapter title="For the everyday, and beyond.">
          <p className={`${body} mt-8`}>
            We design for women who appreciate simplicity but notice the details. Women who find beauty in the understated and prefer pieces that become part of their lives rather than simply follow a season.
          </p>
        </Chapter>

        <Chapter title="A little more considered.">
          <p className={`${body} mt-8`}>
            <BrandName className="text-[1.16em] leading-none" /> is an evolving design house, with each collection exploring textures, shapes and everyday expressions of personal style.
          </p>
        </Chapter>

        <section className="pt-32 pb-28 md:pt-52 md:pb-[184px]">
          <p className="font-serif text-[39px] leading-[1.08] tracking-[-0.015em] md:text-[clamp(46px,5.4vw,92px)] md:leading-[1.02]">
            <span className="block text-balance">Not made for a moment.</span>{" "}
            <span className="block text-balance">Made to be part of many.</span>
          </p>
          <p className="mt-10 text-[17px] text-balance">
            <BrandName className="text-[1.22em]" /> — Carry your own kind of elegance.
          </p>
          <a href={LAUNCHED ? "/#bags" : "/#waitlist"} className="mt-[52px] inline-block border-b border-current pb-[5px] text-[17px]">
            {LAUNCHED ? "See the bags" : "Join the waitlist"}
          </a>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
```
