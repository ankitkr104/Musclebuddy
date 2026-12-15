import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  Heart,
  Leaf,
  MapPin,
  Sparkles,
  Utensils,
} from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { BUSINESS_CONFIG } from "@/config/businessConfig";
import { MEALS } from "@/data/meals";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Discover MuscleBuddy — a growing healthy-food startup near IIT Patna making fresh, protein-rich meals delicious, convenient, and accessible.",
  alternates: {
    canonical: `${BUSINESS_CONFIG.siteUrl}/about`,
  },
};

const HIGHLIGHTS = [
  {
    icon: Dumbbell,
    title: "High Protein",
    description:
      "Meals crafted with protein-rich ingredients like paneer, oats, peanut butter, and whole grains to support active lifestyles.",
  },
  {
    icon: Leaf,
    title: "Fresh & Wholesome",
    description:
      "Prepared fresh with real fruits, seeds, nuts, and balanced ingredients for everyday nutrition.",
  },
  {
    icon: Sparkles,
    title: "Nutrient Rich",
    description:
      "Thoughtfully portioned bowls and snacks with clear estimated protein, calories, and carbs.",
  },
  {
    icon: CheckCircle2,
    title: "Thoughtful Ingredients",
    description:
      "We highlight product-specific traits accurately — such as No Added Sugar or Dark Chocolate options where applicable.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-mb-cream">
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* A. Hero Section */}
        <section className="bg-mb-cream border-b border-mb-border py-12 md:py-20">
          <div className="mb-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <Badge variant="leaf">{BUSINESS_CONFIG.slogan}</Badge>
              <h1 className="font-heading text-4xl sm:text-5xl font-extrabold text-mb-forest leading-[1.1]">
                Healthy Eating Should Be{" "}
                <span className="text-mb-green">Delicious.</span>
              </h1>
              <p className="text-base sm:text-lg text-mb-muted leading-relaxed max-w-xl">
                {BUSINESS_CONFIG.officialDescription}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Link href="/#menu">
                  <Button variant="primary" size="lg" className="w-full sm:w-auto">
                    Explore Our Menu
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/contact">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto">
                    Contact MuscleBuddy
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[4/3] rounded-3xl overflow-hidden border-4 border-mb-white shadow-[var(--mb-shadow-card-hover)]">
                <Image
                  src="/images/hero-protein-bowl.jpg"
                  alt="Fresh MuscleBuddy protein-rich healthy bowl"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                  priority
                />
              </div>
            </div>
          </div>
        </section>

        {/* B & C. Our Story & Mission */}
        <section className="py-12 md:py-16 bg-mb-white border-b border-mb-border">
          <div className="mb-container max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card padding="lg" className="space-y-3 bg-mb-cream/50">
              <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-green flex items-center justify-center">
                <Heart className="h-5 w-5" />
              </div>
              <h2 className="font-heading text-2xl font-bold text-mb-forest">
                Our Story
              </h2>
              <p className="text-sm sm:text-base text-mb-charcoal leading-relaxed">
                {BUSINESS_CONFIG.officialDescription}
              </p>
              <p className="text-sm text-mb-muted leading-relaxed">
                As a growing healthy-food startup, MuscleBuddy focuses on
                practical, nutritious meals that fit effortlessly into busy
                student and fitness routines.
              </p>
            </Card>

            <Card padding="lg" className="space-y-3 bg-mb-cream/50">
              <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-green flex items-center justify-center">
                <Utensils className="h-5 w-5" />
              </div>
              <h2 className="font-heading text-2xl font-bold text-mb-forest">
                Our Mission
              </h2>
              <p className="text-sm sm:text-base text-mb-charcoal leading-relaxed">
                Our mission is to make nutritious, protein-rich food enjoyable,
                convenient, and accessible — without sacrificing taste or
                transparency.
              </p>
              <p className="text-sm text-mb-muted leading-relaxed">
                Every item on our menu displays clear portion sizes, pricing in
                INR, and estimated nutritional values so you know exactly what
                you&apos;re ordering.
              </p>
            </Card>
          </div>
        </section>

        {/* D. What Makes MuscleBuddy Different */}
        <section className="py-12 md:py-16">
          <div className="mb-container max-w-5xl space-y-8">
            <div className="text-center space-y-2">
              <p className="text-xs font-heading font-bold uppercase tracking-wider text-mb-green">
                Why Choose Us
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-mb-forest">
                What Makes MuscleBuddy Different?
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.title} padding="md" className="space-y-2.5">
                    <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-green flex items-center justify-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-heading text-base font-bold text-mb-forest">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-mb-muted leading-relaxed">
                      {item.description}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* E. Our Food Philosophy & Real Menu Showcase */}
        <section className="py-12 md:py-16 bg-mb-white border-t border-b border-mb-border">
          <div className="mb-container max-w-5xl space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <p className="text-xs font-heading font-bold uppercase tracking-wider text-mb-green">
                Our Food Philosophy
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-mb-forest">
                Practical, Enjoyable Nutrition
              </h2>
              <p className="text-sm text-mb-muted leading-relaxed">
                Healthy eating only sticks when you genuinely look forward to
                your meal. Explore our official menu items crafted daily:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {MEALS.map((meal) => (
                <Card key={meal.id} padding="none" className="overflow-hidden flex flex-col">
                  <div className="relative aspect-[4/3] bg-mb-cream">
                    <Image
                      src={meal.imageUrl}
                      alt={meal.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="p-4 space-y-1.5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-heading text-base font-bold text-mb-forest">
                          {meal.name}
                        </h3>
                        <span className="mb-price text-sm shrink-0">
                          ₹{meal.priceInr}
                        </span>
                      </div>
                      <p className="text-xs text-mb-muted mt-1 line-clamp-2">
                        {meal.shortDescription}
                      </p>
                    </div>
                    <p className="text-[11px] font-medium text-mb-green pt-2">
                      Est. Protein: {meal.nutrition.protein}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* F. Location + G. Call to Action */}
        <section className="py-12 md:py-16">
          <div className="mb-container max-w-5xl space-y-8">
            <Card padding="lg" className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-heading font-bold uppercase tracking-wider text-mb-green">
                  <MapPin className="h-4 w-4" />
                  Our Location
                </div>
                <h2 className="font-heading text-2xl font-bold text-mb-forest">
                  {BUSINESS_CONFIG.address}
                </h2>
                <p className="text-sm text-mb-muted">
                  Kitchen pickup and local delivery available near IIT Patna
                  &bull; Hours: {BUSINESS_CONFIG.hours}
                </p>
              </div>
              <Link href="/contact" className="shrink-0">
                <Button variant="outline" size="md">
                  Get Directions &amp; Support
                </Button>
              </Link>
            </Card>

            <Card
              padding="lg"
              className="bg-mb-forest text-mb-white border-mb-green flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
            >
              <div className="space-y-2">
                <p className="text-xs font-heading font-bold uppercase tracking-wider text-mb-leaf">
                  {BUSINESS_CONFIG.slogan}
                </p>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-mb-white">
                  Make a Healthier Choice Today.
                </h2>
                <p className="text-sm text-mb-cream/85 max-w-xl">
                  Browse our fresh bowls and healthy snacks or reach out to our
                  team with any questions.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Link href="/#menu">
                  <Button
                    variant="secondary"
                    size="md"
                    className="bg-mb-leaf text-mb-forest hover:bg-mb-leaf/90"
                  >
                    Explore Our Menu
                  </Button>
                </Link>
                <Link href="/contact">
                  <Button
                    variant="outline"
                    size="md"
                    className="border-mb-white/70 text-mb-white hover:bg-mb-white/10"
                  >
                    Contact MuscleBuddy
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
