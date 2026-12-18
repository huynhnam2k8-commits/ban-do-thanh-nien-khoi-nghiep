import { Footer } from '../layout/Footer';
import { BentoShowcase } from './BentoShowcase';
import { FeaturedCarousel } from './FeaturedCarousel';
import { HeroSection } from './HeroSection';
import { ProcessSteps } from './ProcessSteps';

export function OverviewPage() {
  return (
    <>
      <HeroSection />
      <BentoShowcase />
      <ProcessSteps />
      <FeaturedCarousel />
      <Footer />
    </>
  );
}
