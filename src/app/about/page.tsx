import type { Metadata } from 'next';
import AboutView from '@/frontend/features/landing/AboutView';

export const metadata: Metadata = {
  title: 'About - SORvÈNE',
  description: 'SORvÈNE is a contemporary handbag label with a quiet point of view.',
};

/** Landing site: about SORvÈNE. */
export default function AboutPage() {
  return <AboutView />;
}
