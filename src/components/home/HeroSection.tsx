import Link from "next/link";
import { ArrowRight, CheckCircle2, Leaf } from "lucide-react";
import { HeroDishCarousel } from "@/components/home/HeroDishCarousel";
import { Button } from "@/components/ui/Button";

export function HeroSection() {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-mb-cream border-b border-mb-border"
    >
      {/* Subtle organic leaf & botanical accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-mb-leaf/12"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-mb-green/6"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-12 left-6 text-mb-leaf/25 hidden xl:block mb-float-gentle"
      >
        <Leaf className="h-14 w-14 -rotate-12" strokeWidth={1.4} />
      </div>

      <div className="mb-container relative py-12 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Column: Staggered Copy & CTAs */}
        <div className="lg:col-span-6 space-y-6">
          <h1
            className="font-heading text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold text-mb-forest tracking-tight leading-[1.1] mb-animate-fade-up"
            style={{ animationDelay: "80ms" }}
          >
            Choose Healthy.{" "}
            <span className="relative inline-block text-mb-green">
              Live Stronger.
              <span
                aria-hidden="true"
                className="absolute left-0 -bottom-1 h-1.5 w-full rounded-full bg-mb-leaf/60"
              />
            </span>
          </h1>

          <p
            className="text-base sm:text-lg text-mb-muted max-w-xl leading-relaxed mb-animate-fade-up"
            style={{ animationDelay: "150ms" }}
          >
            Fuel your fitness journey with fresh, delicious and protein-rich
            meals made to keep you going.
          </p>

          {/* Primary & Secondary CTAs */}
          <div
            className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1 mb-animate-fade-up"
            style={{ animationDelay: "220ms" }}
          >
            <Link href="#menu" className="w-full sm:w-auto">
              <Button variant="primary" size="lg" className="w-full sm:w-auto">
                Explore Our Menu
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="#menu" className="w-full sm:w-auto">
              <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                Order Now
              </Button>
            </Link>
          </div>

          {/* Quick Brand Guarantees + Price Anchor */}
          <div
            className="pt-5 border-t border-mb-border grid grid-cols-3 gap-2 sm:gap-3 max-w-lg mb-animate-fade-up"
            style={{ animationDelay: "290ms" }}
          >
            <div className="rounded-xl bg-mb-white/80 border border-mb-border px-2.5 sm:px-3 py-2 sm:py-2.5">
              <p className="font-heading text-sm sm:text-lg font-extrabold text-mb-forest">
                ₹59+
              </p>
              <p className="text-[10px] sm:text-[11px] font-medium text-mb-muted leading-tight">
                Fresh Bowls &amp; Snacks
              </p>
            </div>
            <div className="rounded-xl bg-mb-white/80 border border-mb-border px-2.5 sm:px-3 py-2 sm:py-2.5">
              <p className="font-heading text-sm sm:text-lg font-extrabold text-mb-forest">
                23–26 g
              </p>
              <p className="text-[10px] sm:text-[11px] font-medium text-mb-muted leading-tight">
                Est. Bowl Protein
              </p>
            </div>
            <div className="rounded-xl bg-mb-white/80 border border-mb-border px-2.5 sm:px-3 py-2 sm:py-2.5">
              <p className="font-heading text-sm sm:text-lg font-extrabold text-mb-forest flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-mb-leaf shrink-0" />
                Fresh
              </p>
              <p className="text-[10px] sm:text-[11px] font-medium text-mb-muted leading-tight">
                No Added Sugar
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Auto-Scrolling Horizontal Food Carousel */}
        <div
          className="lg:col-span-6 relative mb-animate-fade-up"
          style={{ animationDelay: "160ms" }}
        >
          <HeroDishCarousel />
        </div>
      </div>
    </section>
  );
}
