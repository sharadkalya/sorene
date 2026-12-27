import SiteFooter from './SiteFooter';
import SiteHeader from './SiteHeader';
import AboutPreviewSection from './home/AboutPreviewSection';
import BagsSection from './home/BagsSection';
import HeroSection from './home/HeroSection';
import PouchCloseSection from './home/PouchCloseSection';
import WaitlistSection from './home/WaitlistSection';

export default function HomeView() {
  return (
    <div className="bg-base-100 font-sans text-base leading-relaxed text-base-content">
      <SiteHeader overlay />
      <main>
        <HeroSection />
        <BagsSection />
        <PouchCloseSection />
        <AboutPreviewSection />
        <WaitlistSection />
      </main>
      <SiteFooter />
    </div>
  );
}
