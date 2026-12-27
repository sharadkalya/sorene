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
