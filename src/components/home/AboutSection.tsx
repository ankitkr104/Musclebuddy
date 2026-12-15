import {
  Compass,
  Dumbbell,
  HeartHandshake,
  Leaf,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

const STORY_CARDS = [
  {
    title: "Our Story",
    description:
      "Started right near IIT Patna Main Gate 1 to solve a simple everyday problem: finding genuinely tasty, protein-rich meals without heavy restaurant oil or guesswork.",
    icon: Compass,
  },
  {
    title: "Our Mission",
    description:
      "To make clean, macro-conscious eating convenient, affordable, and enjoyable for students, athletes, and busy professionals every single day.",
    icon: HeartHandshake,
  },
];

const TRUST_PILLARS = [
  {
    title: "Why Choose MuscleBuddy?",
    description:
      "Consistent portioning, transparent ingredient lists, and quick campus-friendly service built around your workout and class schedule.",
    icon: Dumbbell,
  },
  {
    title: "Freshness & Quality",
    description:
      "Prepared fresh in small batches using crisp vegetables, clean protein sources, and zero reused frying oil.",
    icon: ShieldCheck,
  },
  {
    title: "Our Food Philosophy",
    description:
      "Real whole foods, balanced textures, and bold natural herbs—because nutritious meals should feel like a reward, not a chore.",
    icon: Leaf,
  },
];

export function AboutSection() {
  return (
    <section id="about" className="bg-mb-white py-16 border-b border-mb-border">
      <div className="mb-container space-y-12">
        <SectionHeading
          eyebrow="About Us"
          title="Good Food. Stronger You."
          description="At MuscleBuddy, we believe healthy eating should be delicious, convenient and accessible. Our goal is to make nutritious food an enjoyable part of your everyday lifestyle."
          align="center"
        />

        {/* Our Story & Our Mission */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {STORY_CARDS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.title} delayMs={idx * 90}>
                <Card padding="lg" className="bg-mb-cream/55 h-full group">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="h-11 w-11 rounded-xl bg-mb-forest text-mb-leaf flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-heading text-xl font-bold text-mb-forest">
                      {item.title}
                    </h3>
                  </div>
                  <p className="text-sm sm:text-base text-mb-muted leading-relaxed">
                    {item.description}
                  </p>
                </Card>
              </Reveal>
            );
          })}
        </div>

        {/* Why Choose MuscleBuddy, Freshness & Quality, Our Food Philosophy */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TRUST_PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <Reveal key={pillar.title} delayMs={idx * 80}>
                <Card interactive padding="md" className="h-full group">
                  <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-forest flex items-center justify-center mb-4 transition-transform duration-200 group-hover:scale-110">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-heading text-lg font-bold text-mb-forest">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm text-mb-muted leading-relaxed">
                    {pillar.description}
                  </p>
                </Card>
              </Reveal>
            );
          })}
        </div>

        <div className="rounded-2xl bg-mb-tint/70 border border-mb-leaf/35 px-6 py-4 flex flex-wrap items-center justify-center gap-3 text-center">
          <Sparkles className="h-4 w-4 text-mb-green shrink-0" />
          <p className="text-sm font-medium text-mb-forest">
            Crafted fresh daily near IIT Patna Main Gate 1 — built for clean
            consistency.
          </p>
        </div>
      </div>
    </section>
  );
}
