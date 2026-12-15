import { Camera, Clock, Mail, MapPin, Phone } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { BUSINESS_CONFIG } from "@/config/businessConfig";

export function LocationContactSection() {
  return (
    <section id="contact" className="bg-mb-cream py-16">
      <div className="mb-container">
        <SectionHeading
          eyebrow="Visit or Reach Us"
          title="Location & Contact"
          description="Conveniently located near IIT Patna Main Gate 1 for quick pickups and campus deliveries."
        />

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Configurable Contact Details Card */}
          <Card padding="lg" className="lg:col-span-5 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-forest flex items-center justify-center shrink-0">
                  <MapPin className="h-5 w-5 text-mb-green" />
                </div>
                <div>
                  <h3 className="font-heading text-sm font-bold text-mb-forest">
                    Kitchen Location
                  </h3>
                  <p className="mt-0.5 text-sm text-mb-charcoal">
                    {BUSINESS_CONFIG.address}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-forest flex items-center justify-center shrink-0">
                  <Clock className="h-5 w-5 text-mb-green" />
                </div>
                <div>
                  <h3 className="font-heading text-sm font-bold text-mb-forest">
                    Service Hours
                  </h3>
                  <p className="mt-0.5 text-sm text-mb-charcoal">
                    {BUSINESS_CONFIG.hours}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-forest flex items-center justify-center shrink-0">
                  <Phone className="h-5 w-5 text-mb-green" />
                </div>
                <div>
                  <h3 className="font-heading text-sm font-bold text-mb-forest">
                    Phone / WhatsApp
                  </h3>
                  <p className="mt-0.5 text-sm text-mb-muted">
                    {BUSINESS_CONFIG.contactPhone ||
                      "Configurable via NEXT_PUBLIC_CONTACT_PHONE"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-forest flex items-center justify-center shrink-0">
                  <Mail className="h-5 w-5 text-mb-green" />
                </div>
                <div>
                  <h3 className="font-heading text-sm font-bold text-mb-forest">
                    Email
                  </h3>
                  <a
                    href={`mailto:${BUSINESS_CONFIG.contactEmail}`}
                    className="mt-0.5 inline-block text-sm text-mb-charcoal hover:text-mb-green hover:underline transition-colors"
                  >
                    {BUSINESS_CONFIG.contactEmail}
                  </a>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-mb-border flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-mb-forest">
                <Camera className="h-4 w-4 text-mb-green" />
                Instagram
              </span>
              <a
                href={BUSINESS_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-heading text-sm font-bold text-mb-green hover:text-mb-forest hover:underline"
              >
                {BUSINESS_CONFIG.instagramHandle}
              </a>
            </div>
          </Card>

          {/* Map Embed or Placeholder */}
          <Card padding="none" className="lg:col-span-7 overflow-hidden flex flex-col">
            {BUSINESS_CONFIG.googleMapsEmbedUrl ? (
              <iframe
                src={BUSINESS_CONFIG.googleMapsEmbedUrl}
                title="MuscleBuddy Location Map"
                className="w-full h-full min-h-[320px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="flex-1 min-h-[320px] bg-mb-white p-8 flex flex-col items-center justify-center text-center">
                <div className="h-14 w-14 rounded-2xl bg-mb-tint border border-mb-leaf/40 text-mb-forest flex items-center justify-center mb-4">
                  <MapPin className="h-7 w-7 text-mb-green" />
                </div>
                <Badge variant="leaf" className="mb-3">
                  Map Placeholder
                </Badge>
                <h3 className="font-heading text-xl font-bold text-mb-forest">
                  {BUSINESS_CONFIG.locationHeadline}
                </h3>
                <p className="mt-2 text-sm text-mb-muted max-w-md leading-relaxed">
                  Exact storefront pin and Google Maps embed will appear here
                  once the final shop coordinates are confirmed. Set{" "}
                  <code className="px-1.5 py-0.5 rounded bg-mb-cream border border-mb-border text-xs font-mono">
                    NEXT_PUBLIC_MAPS_EMBED_URL
                  </code>{" "}
                  to activate.
                </p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </section>
  );
}
