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
