import { FeatureHighlights } from "@/components/home/FeatureHighlights";
import { HeroSection } from "@/components/home/HeroSection";
import { OrderOptionsSection } from "@/components/home/OrderOptionsSection";
import { StayConnectedSection } from "@/components/home/StayConnectedSection";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { MenuSection } from "@/components/menu/MenuSection";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-mb-cream">
      <Navbar />

      <main id="main-content" className="flex-1">
        <HeroSection />
        <FeatureHighlights />
        <MenuSection />
        <OrderOptionsSection />
        <TestimonialsSection />
        <StayConnectedSection />
      </main>

      <Footer />
    </div>
  );
}
