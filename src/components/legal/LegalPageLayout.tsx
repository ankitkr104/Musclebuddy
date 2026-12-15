import React from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Card } from "@/components/ui/Card";
import { BUSINESS_CONFIG } from "@/config/businessConfig";

export interface LegalTocItem {
  id: string;
  title: string;
}

interface LegalPageLayoutProps {
  eyebrow: string;
  title: string;
  description: string;
  lastUpdated: string;
  toc: LegalTocItem[];
  children: React.ReactNode;
}

export function LegalPageLayout({
  eyebrow,
  title,
  description,
  lastUpdated,
  toc,
  children,
}: LegalPageLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-mb-cream">
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* Header */}
        <section className="bg-mb-white border-b border-mb-border py-10 md:py-14">
          <div className="mb-container max-w-4xl">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-mb-green hover:text-mb-forest mb-4"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>

            <div className="inline-flex items-center gap-2 rounded-full bg-mb-tint border border-mb-leaf/40 px-3.5 py-1 text-xs font-heading font-bold uppercase tracking-wider text-mb-forest mb-3 ml-0 block w-fit">
              <ShieldCheck className="h-3.5 w-3.5 text-mb-green" />
              {eyebrow}
            </div>

            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-mb-forest">
              {title}
            </h1>

            <p className="mt-3 text-base text-mb-muted max-w-2xl leading-relaxed">
              {description}
            </p>

            <p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-mb-muted bg-mb-cream border border-mb-border rounded-full px-3.5 py-1.5">
              <Calendar className="h-3.5 w-3.5 text-mb-green" />
              Last Updated: {lastUpdated}
            </p>
          </div>
        </section>

        {/* Body + TOC */}
        <section className="py-10 md:py-14">
          <div className="mb-container max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Table of Contents */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24">
              <Card padding="md" className="space-y-3">
                <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-mb-green">
                  On This Page
                </h2>
                <nav aria-label="Section navigation">
                  <ul className="space-y-1.5 text-sm">
                    {toc.map((item) => (
                      <li key={item.id}>
                        <a
                          href={`#${item.id}`}
                          className="block rounded-lg px-2.5 py-1.5 text-mb-charcoal hover:bg-mb-tint hover:text-mb-forest transition-colors"
                        >
                          {item.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              </Card>
            </aside>

            {/* Legal Content */}
            <div className="lg:col-span-8 space-y-6">
              <Card padding="lg" className="space-y-8 text-sm sm:text-[15px] text-mb-charcoal leading-relaxed">
                {children}
              </Card>

              {/* Official Business Contact Card */}
              <Card padding="md" className="bg-mb-tint/70 border-mb-leaf/40 space-y-3">
                <h2 className="font-heading text-base font-bold text-mb-forest">
                  Official MuscleBuddy Contact Information
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-mb-charcoal">
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-mb-green shrink-0" />
                    <a
                      href={BUSINESS_CONFIG.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-mb-forest underline"
                    >
                      {BUSINESS_CONFIG.contactPhone} (WhatsApp / Phone)
                    </a>
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-mb-green shrink-0" />
                    <a
                      href={`mailto:${BUSINESS_CONFIG.contactEmail}`}
                      className="font-semibold text-mb-forest underline break-all"
                    >
                      {BUSINESS_CONFIG.contactEmail}
                    </a>
                  </p>
                  <p className="flex items-start gap-2 sm:col-span-2 text-mb-muted">
                    <MapPin className="h-4 w-4 text-mb-green shrink-0 mt-0.5" />
                    <span>
                      {BUSINESS_CONFIG.address} &bull; Hours: {BUSINESS_CONFIG.hours}
                    </span>
                  </p>
                </div>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
