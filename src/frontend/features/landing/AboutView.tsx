import SiteFooter from './SiteFooter';
import SiteHeader from './SiteHeader';
import AboutChapters from './about/AboutChapters';
import AboutClosing from './about/AboutClosing';
import AboutHero from './about/AboutHero';
import AboutIntro from './about/AboutIntro';

export default function AboutView() {
  return (
    <div className="bg-base-100 font-sans text-base leading-relaxed text-base-content">
      <SiteHeader current="about" />
      <main className="px-5 pt-16 text-center md:px-14 md:pt-32">
        <AboutHero />
        <AboutIntro />
        <AboutChapters />
        <AboutClosing />
      </main>
      <SiteFooter />
    </div>
  );
}
