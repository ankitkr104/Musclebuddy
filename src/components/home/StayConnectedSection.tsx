import Image from "next/image";
import {
  Bell,
  Camera,
  ExternalLink,
  Gift,
  MessageCircle,
  PlaySquare,
  Sparkles,
  TrendingUp,
  Users,
  Video,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { BUSINESS_CONFIG } from "@/config/businessConfig";

const STAY_CONNECTED_BENEFITS = [
  { label: "Latest Updates", icon: Bell },
  { label: "New Menu Launches", icon: Sparkles },
  { label: "Behind The Scenes", icon: Video },
  { label: "Exclusive Offers", icon: Gift },
  { label: "Community & More", icon: Users },
  { label: "Revenue & Growth", icon: TrendingUp },
];

const GALLERY_ITEMS = [
  {
    src: "/images/choco-comfort-bowl.jpg",
    alt: "Choco Comfort Bowl",
    caption: "Choco Comfort Bowl",
  },
  {
    src: "/images/triple-power-banana-sandwich.jpg",
    alt: "Triple-Power Banana Sandwich",
    caption: "Triple-Power Banana Sandwich",
  },
  {
    src: "/images/chia-pudding.jpg",
    alt: "Chia Pudding",
    caption: "Chia Pudding",
  },
  {
    src: "/images/overnight-oats.jpg",
    alt: "Overnight Oats",
    caption: "Overnight Oats",
  },
];

export function StayConnectedSection() {
  const whatsappChatUrl = `https://wa.me/${BUSINESS_CONFIG.whatsappDigits}`;

  return (
    <section
      id="stay-connected"
      className="bg-mb-white py-16 border-b border-mb-border"
    >
      <div className="mb-container space-y-12">
        {/* Heading & Follow CTA */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <SectionHeading
            eyebrow="STAY CONNECTED"
            title="STAY CONNECTED"
            description="Follow us on your favourite platform for:"
          />

          <a
            href={BUSINESS_CONFIG.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="self-start md:self-auto"
          >
            <Button variant="primary" size="md">
              <Camera className="h-4 w-4 text-mb-leaf" />
              Follow {BUSINESS_CONFIG.instagramHandle}
              <ExternalLink className="h-3.5 w-3.5 opacity-80" />
            </Button>
          </a>
        </div>

        {/* 6 Feature Blocks */}
        <Reveal>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {STAY_CONNECTED_BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-2xl bg-mb-cream/70 border border-mb-border p-4 flex flex-col items-center text-center gap-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-mb-leaf/60 hover:bg-mb-tint/50"
                >
                  <div className="h-9 w-9 rounded-xl bg-mb-tint text-mb-forest flex items-center justify-center">
                    <Icon className="h-4 w-4 text-mb-green" />
                  </div>
                  <p className="font-heading text-xs sm:text-sm font-bold text-mb-forest">
                    {item.label}
                  </p>
                </div>
              );
            })}
          </div>
        </Reveal>

        {/* Social Media Channels (Instagram, WhatsApp, YouTube, Snapchat) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <Card interactive padding="md" className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-forest flex items-center justify-center">
                  <Camera className="h-5 w-5 text-mb-green" />
                </div>
                <Badge variant="leaf">Official</Badge>
              </div>
              <h3 className="font-heading text-base font-bold text-mb-forest">
                Instagram
              </h3>
              <p className="text-sm text-mb-muted mt-1">
                {BUSINESS_CONFIG.instagramHandle}
              </p>
            </div>
            <a
              href={BUSINESS_CONFIG.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-heading font-bold text-mb-green hover:text-mb-forest"
            >
              Open Profile <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </Card>

          <Card interactive padding="md" className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-forest flex items-center justify-center">
                  <MessageCircle className="h-5 w-5 text-mb-green" />
                </div>
                <Badge variant="leaf">Direct Orders</Badge>
              </div>
              <h3 className="font-heading text-base font-bold text-mb-forest">
                WhatsApp
              </h3>
              <p className="text-sm text-mb-muted mt-1">
                {BUSINESS_CONFIG.whatsappDisplay}
              </p>
            </div>
            <a
              href={whatsappChatUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-heading font-bold text-mb-green hover:text-mb-forest"
            >
              Chat on WhatsApp <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </Card>

          <Card interactive padding="md" className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-forest flex items-center justify-center">
                  <PlaySquare className="h-5 w-5 text-mb-green" />
                </div>
                <Badge variant="neutral">Channel</Badge>
              </div>
              <h3 className="font-heading text-base font-bold text-mb-forest">
                YouTube
              </h3>
              <p className="text-sm text-mb-muted mt-1">
                {BUSINESS_CONFIG.youtubeHandle}
              </p>
            </div>
            <a
              href={BUSINESS_CONFIG.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-heading font-bold text-mb-green hover:text-mb-forest"
            >
              Visit Channel <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </Card>

          <Card padding="md" className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-forest flex items-center justify-center">
                  <Sparkles className="h-5 w-5 text-mb-green" />
                </div>
                <Badge variant="neutral">Social</Badge>
              </div>
              <h3 className="font-heading text-base font-bold text-mb-forest">
                Snapchat
              </h3>
              <p className="text-sm text-mb-muted mt-1">
                {BUSINESS_CONFIG.snapchatHandle}
              </p>
            </div>
            <p className="mt-4 text-xs text-mb-muted">
              Add us by handle on Snapchat
            </p>
          </Card>
        </div>

        {/* Food Photography Gallery */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {GALLERY_ITEMS.map((item) => (
            <a
              key={item.src}
              href={BUSINESS_CONFIG.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative aspect-square rounded-2xl overflow-hidden border border-mb-border bg-mb-cream shadow-[var(--mb-shadow-card)]"
            >
              <Image
                src={item.src}
                alt={item.alt}
                fill
                sizes="(max-width: 640px) 50vw, 25vw"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-mb-charcoal/80 via-mb-charcoal/35 to-transparent p-3.5">
                <p className="text-xs font-heading font-semibold text-mb-white">
                  {item.caption}
                </p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
