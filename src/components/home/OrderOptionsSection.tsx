import {
  CalendarClock,
  MessageCircle,
  SlidersHorizontal,
  Truck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { BUSINESS_CONFIG } from "@/config/businessConfig";

const ORDER_OPTIONS = [
  {
    title: "Home Delivery",
    description:
      "Quick, reliable delivery near IIT Patna Main Gate 1 and surrounding student hostels.",
    icon: Truck,
  },
  {
    title: "Bulk & Group Orders",
    description:
      "Planning a hostel event, gym meetup, or study group? Order protein bowls and sandwiches in bulk.",
    icon: Users,
  },
  {
    title: "Pre-Orders",
    description:
      "Reserve your morning Overnight Oats, Chia Pudding, or post-gym meal ahead of time.",
    icon: CalendarClock,
  },
  {
    title: "Customization Available",
    description:
      "Choose Half or Full sizes, extra protein, additional toppings, or ingredient preferences.",
    icon: SlidersHorizontal,
  },
];

export function OrderOptionsSection() {
  const bulkOrderUrl = `https://wa.me/${
    BUSINESS_CONFIG.whatsappDigits
  }?text=${encodeURIComponent(
    "Hello MuscleBuddy! I would like to inquire about a Bulk / Group Order."
  )}`;

  const preOrderUrl = `https://wa.me/${
    BUSINESS_CONFIG.whatsappDigits
  }?text=${encodeURIComponent(
    "Hello MuscleBuddy! I would like to schedule a Pre-Order."
  )}`;

  return (
    <section
      id="order-options"
      className="bg-mb-white py-16 border-b border-mb-border"
    >
      <div className="mb-container space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <SectionHeading
            eyebrow="Flexible Ordering"
            title="Order Your Way"
            description="Whether it is a single bowl, a scheduled morning pre-order, or a hostel group order—MuscleBuddy makes it effortless."
          />

          <div className="flex flex-wrap gap-3">
            <a href={bulkOrderUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="primary" size="md">
                <MessageCircle className="h-4 w-4 text-mb-leaf" />
                Bulk Order Inquiry
              </Button>
            </a>
            <a href={preOrderUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="md">
                <CalendarClock className="h-4 w-4 text-mb-green" />
                Schedule Pre-Order
              </Button>
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {ORDER_OPTIONS.map((option, idx) => {
            const Icon = option.icon;
            return (
              <Reveal key={option.title} delayMs={idx * 75}>
                <Card interactive padding="md" className="h-full group">
                  <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-forest flex items-center justify-center mb-4 transition-transform duration-200 group-hover:scale-110">
                    <Icon className="h-5 w-5 text-mb-green" />
                  </div>
                  <h3 className="font-heading text-lg font-bold text-mb-forest">
                    {option.title}
                  </h3>
                  <p className="mt-2 text-sm text-mb-muted leading-relaxed">
                    {option.description}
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
