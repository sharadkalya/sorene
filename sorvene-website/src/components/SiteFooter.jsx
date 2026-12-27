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
