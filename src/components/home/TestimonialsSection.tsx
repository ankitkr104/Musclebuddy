import { ExternalLink, MessageSquareQuote, Star } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { BUSINESS_CONFIG } from "@/config/businessConfig";

const PRODUCT_REVIEW_FORM_URL = BUSINESS_CONFIG.reviewFormUrl;

const CUSTOMER_REVIEWS = [
  {
    id: "review-1",
    name: "Rohan Verma",
    role: "IIT Patna · B.Tech",
    dish: "Choco Comfort Bowl",
    rating: 5,
    quote:
      "My go-to post-workout meal right after evening gym. The Choco Comfort Bowl tastes like a dessert but keeps my protein goals on track, and delivery near Main Gate 1 is super quick.",
  },
  {
    id: "review-2",
    name: "Ananya Singh",
    role: "Daily Meal Subscriber",
    dish: "Overnight Oats",
    rating: 5,
    quote:
      "Fresh fruits, zero artificial aftertaste, and always packed neatly. Having MuscleBuddy near campus makes eating clean during busy semester weeks effortless.",
  },
  {
    id: "review-3",
    name: "Aditya Raj",
    role: "Fitness Enthusiast",
    dish: "Triple-Power Banana Sandwich",
    rating: 5,
    quote:
      "Finally a place in Bihta that takes clean nutrition seriously. The peanut butter and banana sandwich gives solid energy before morning classes.",
  },
  {
    id: "review-4",
    name: "Priya Kumari",
    role: "M.Tech Scholar · IIT Patna",
    dish: "Chia Pudding",
    rating: 5,
    quote:
      "The Chia Pudding is light, refreshing, and genuinely filling. Love how quick the ordering flow is and how responsive the team is on WhatsApp.",
  },
  {
    id: "review-5",
    name: "Karan Mehta",
    role: "Hostel Resident",
    dish: "Fruit & Nut Bowl",
    rating: 5,
    quote:
      "Super generous toppings and crunchy nuts every single time. Easily the healthiest late-evening option around IIT Patna.",
  },
  {
    id: "review-6",
    name: "Sneha Patel",
    role: "Evening Runner",
    dish: "High Protein Chocolate Oats",
    rating: 5,
    quote:
      "Warm, rich, and not overly sweet. You can tell they use real ingredients instead of sugary syrups. Worth every rupee!",
  },
];

function ReviewCard({
  review,
}: {
  review: (typeof CUSTOMER_REVIEWS)[number];
}) {
  return (
    <Card
      padding="md"
      className="w-[310px] sm:w-[350px] shrink-0 flex flex-col justify-between bg-mb-white"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-0.5 text-amber-500">
            {Array.from({ length: review.rating }).map((_, idx) => (
              <Star key={idx} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            ))}
          </div>
          <Badge variant="leaf" className="text-[11px]">
            {review.dish}
          </Badge>
        </div>

        <div className="flex items-start gap-2.5">
          <MessageSquareQuote className="h-4 w-4 text-mb-green shrink-0 mt-1" />
          <p className="text-sm text-mb-charcoal/90 leading-relaxed">
            &ldquo;{review.quote}&rdquo;
          </p>
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-mb-border flex items-center justify-between gap-2">
        <div>
          <p className="font-heading text-xs font-bold text-mb-forest">
            {review.name}
          </p>
          <p className="text-[11px] text-mb-muted">{review.role}</p>
        </div>
        <span className="text-[11px] font-medium text-mb-green bg-mb-tint px-2 py-0.5 rounded-full">
          Verified Order
        </span>
      </div>
    </Card>
  );
}

export function TestimonialsSection() {
  return (
    <section
      aria-label="Customer Testimonials"
      className="bg-mb-cream py-16 border-b border-mb-border overflow-hidden"
    >
      <div className="mb-container">
        <SectionHeading
          eyebrow="Community Trust"
          title="What Our Customers Say"
          description="Real feedback from students, athletes, and daily healthy eaters around IIT Patna."
          align="center"
        />
      </div>

      {/* Auto-Scrolling Reviews Marquee */}
      <div className="relative mt-10 mb-marquee-wrapper">
        <div className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-mb-cream to-transparent z-10" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-mb-cream to-transparent z-10" />

        <div className="mb-marquee-track py-2">
          <div className="flex items-stretch shrink-0 gap-5 pr-5">
            {CUSTOMER_REVIEWS.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
          <div className="flex items-stretch shrink-0 gap-5 pr-5" aria-hidden="true">
            {CUSTOMER_REVIEWS.map((review) => (
              <ReviewCard key={`dup-${review.id}`} review={review} />
            ))}
          </div>
        </div>
      </div>

      <div className="mb-container">

        {/* Review Our Products Panel */}
        <div className="mt-10 rounded-3xl bg-mb-forest text-mb-white p-6 sm:p-8 border border-mb-forest shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-mb-white/10 text-mb-leaf text-xs font-heading font-semibold">
              <Star className="h-3.5 w-3.5 fill-mb-leaf text-mb-leaf" />
              <span>Share Your Feedback</span>
            </div>
            <h3 className="font-heading text-xl sm:text-2xl font-bold tracking-tight">
              Review Our Products
            </h3>
            <p className="text-sm text-mb-white/80 leading-relaxed">
              Tried our protein bowls, oats, or healthy treats? Tell us what you
              loved and help us make MuscleBuddy even better.
            </p>
          </div>

          <a
            href={PRODUCT_REVIEW_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="self-start md:self-center shrink-0"
          >
            <Button variant="secondary" size="lg">
              <span>Write a Product Review</span>
              <ExternalLink className="h-4 w-4" />
            </Button>
          </a>
        </div>
      </div>
    </section>
  );
}
