import {
  Dumbbell,
  Leaf,
  ShieldCheck,
  Sparkles,
  Sprout,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

const OFFICIAL_FEATURES = [
  {
    title: "High Protein",
    description:
      "Thoughtfully balanced bowls, oats, and sandwiches designed to help you hit daily protein goals.",
    icon: Dumbbell,
  },
  {
    title: "No Added Sugar",
    description:
      "Naturally sweetened with ripe banana, fresh fruits, dry fruits, and a light touch of honey.",
    icon: ShieldCheck,
  },
  {
    title: "Fresh",
    description:
      "Prepared fresh in small batches near IIT Patna Main Gate 1 with crisp fruits and quality dairy.",
    icon: Leaf,
  },
  {
    title: "No Artificial Flavours",
    description:
      "Real cocoa, creamy peanut butter, chia seeds, and whole oats—zero synthetic flavouring.",
    icon: Sprout,
  },
  {
    title: "Nutrient Rich",
    description:
      "Packed with fiber, healthy fats, dry fruits, and essential micronutrients for steady energy.",
    icon: Sparkles,
  },
];

export function FeatureHighlights() {
  return (
    <section
      aria-label="MuscleBuddy Official Brand Features"
      className="bg-mb-white py-14 md:py-16 border-b border-mb-border"
    >
      <div className="mb-container space-y-10">
        <SectionHeading
          eyebrow="Our Promise"
          title="Healthy Food. Powerful Nutrition. Delicious Taste."
          description="Every MuscleBuddy recipe is crafted around clean ingredients that taste amazing and support an active lifestyle."
          align="center"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {OFFICIAL_FEATURES.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.title} delayMs={idx * 70}>
                <Card
                  interactive
                  padding="md"
                  className="bg-mb-cream/45 flex flex-col h-full group"
                >
                  <div className="h-10 w-10 rounded-xl bg-mb-forest text-mb-leaf flex items-center justify-center mb-4 shrink-0 transition-transform duration-200 group-hover:scale-110">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-heading text-base font-bold text-mb-forest">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-mb-muted leading-relaxed">
                    {item.description}
                  </p>
                </Card>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
