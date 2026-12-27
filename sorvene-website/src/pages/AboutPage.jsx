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
