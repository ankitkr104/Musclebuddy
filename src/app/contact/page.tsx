import type { Metadata } from "next";
import Link from "next/link";
import {
  Camera,
  Clock,
  HelpCircle,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { ContactForm } from "@/components/contact/ContactForm";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { BUSINESS_CONFIG } from "@/config/businessConfig";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Let's connect with MuscleBuddy. Reach us on WhatsApp, email, or Instagram, or send a message for menu, order, and UPI payment support.",
  alternates: {
    canonical: `${BUSINESS_CONFIG.siteUrl}/contact`,
  },
};

const CONTACT_FAQS = [
  {
    q: "How can I place an order?",
    a: "Browse our menu on the homepage, add items to your cart, enter your pickup or delivery details at checkout, pay the exact total via the MuscleBuddy UPI QR code, and submit your UTR number.",
  },
  {
    q: "Which payment methods are accepted?",
    a: "We accept direct UPI QR Code payments through any supported UPI app such as Google Pay, PhonePe, Paytm, or BHIM.",
  },
  {
    q: "How is UPI payment verified?",
    a: "After you submit your UPI Transaction ID (UTR) and optional screenshot, our MuscleBuddy team manually checks the credit in our business UPI/bank account before approving your order.",
  },
  {
    q: "How can I cancel an order?",
    a: "Customers can request cancellation before food preparation starts. Contact us as soon as possible via WhatsApp or email with your Order ID.",
  },
  {
    q: "How can I request a refund?",
    a: "Refunds are handled manually after verification. Reach out via WhatsApp (+91 6203165882) or email (Musclebuddy.in@gmail.com) with your Order ID, name, phone number, UTR, and reason.",
  },
  {
    q: "Where does MuscleBuddy provide delivery?",
    a: "We currently offer kitchen pickup and local delivery near IIT Patna Main Gate 1, Bihta, Bihar, India.",
  },
  {
    q: "How can I contact customer support?",
    a: "You can reach us on WhatsApp (+91 6203165882), by email (Musclebuddy.in@gmail.com), or using the Contact Form on this page during business hours (8:00 AM – 10:00 PM daily).",
  },
];

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-mb-cream">
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* Page Header */}
        <section className="bg-mb-white border-b border-mb-border py-12 md:py-16">
          <div className="mb-container max-w-4xl text-center space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-mb-tint border border-mb-leaf/40 px-3.5 py-1 text-xs font-heading font-bold uppercase tracking-wider text-mb-forest">
              <MessageCircle className="h-3.5 w-3.5 text-mb-green" />
              Customer Support
            </span>
            <h1 className="font-heading text-3xl sm:text-5xl font-extrabold text-mb-forest">
              Let&apos;s Connect with MuscleBuddy
            </h1>
            <p className="text-base sm:text-lg text-mb-muted max-w-2xl mx-auto leading-relaxed">
              Have questions about our menu, orders, payments, or anything else?
              We&apos;re happy to help!
            </p>
          </div>
        </section>

        {/* Contact Cards + Form */}
        <section className="py-12 md:py-16">
          <div className="mb-container max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Official Contact Cards */}
            <div className="lg:col-span-5 space-y-4">
              <Card padding="md" className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-green flex items-center justify-center shrink-0">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-mb-muted">Phone / WhatsApp</p>
                    <p className="font-heading text-base font-bold text-mb-forest">
                      {BUSINESS_CONFIG.contactPhone}
                    </p>
                  </div>
                </div>
                <a
                  href={BUSINESS_CONFIG.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <Button variant="primary" size="sm" fullWidth>
                    <MessageCircle className="h-4 w-4 text-mb-leaf" />
                    Chat on WhatsApp
                  </Button>
                </a>
              </Card>

              <Card padding="md" className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-green flex items-center justify-center shrink-0">
                  <Mail className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-mb-muted">Email Support</p>
                  <a
                    href={`mailto:${BUSINESS_CONFIG.contactEmail}`}
                    className="font-heading text-sm font-bold text-mb-forest underline break-all"
                  >
                    {BUSINESS_CONFIG.contactEmail}
                  </a>
                </div>
              </Card>

              <Card padding="md" className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-green flex items-center justify-center shrink-0">
                  <Camera className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-mb-muted">Instagram</p>
                  <a
                    href={BUSINESS_CONFIG.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-heading text-sm font-bold text-mb-forest underline"
                  >
                    {BUSINESS_CONFIG.instagramHandle}
                  </a>
                </div>
              </Card>

              <Card padding="md" className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-green flex items-center justify-center shrink-0">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-mb-muted">Business Location</p>
                    <p className="text-sm font-semibold text-mb-charcoal">
                      {BUSINESS_CONFIG.address}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-2 border-t border-mb-border">
                  <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-green flex items-center justify-center shrink-0">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-mb-muted">Business Hours</p>
                    <p className="text-sm font-semibold text-mb-forest">
                      {BUSINESS_CONFIG.hours}
                    </p>
                  </div>
                </div>
              </Card>
            </div>

            {/* Right: Working Support Form */}
            <div className="lg:col-span-7">
              <ContactForm />
            </div>
          </div>
        </section>

        {/* Visit Our Kitchen & Map */}
        <section className="pb-12 md:pb-16">
          <div className="mb-container max-w-5xl">
            <Card padding="none" className="overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-center space-y-4 bg-mb-white">
                <span className="inline-flex items-center gap-1.5 text-xs font-heading font-bold uppercase tracking-wider text-mb-green">
                  <MapPin className="h-4 w-4" />
                  Visit or Pick Up
                </span>
                <h2 className="font-heading text-2xl font-bold text-mb-forest">
                  {BUSINESS_CONFIG.locationHeadline}
                </h2>
                <p className="text-sm text-mb-muted leading-relaxed">
                  Conveniently located at{" "}
                  <strong className="text-mb-charcoal">
                    {BUSINESS_CONFIG.address}
                  </strong>{" "}
                  for quick pickups and local deliveries near IIT Patna.
                </p>
                <div className="pt-2 border-t border-mb-border text-xs sm:text-sm text-mb-charcoal space-y-1">
                  <p>
                    <span className="font-semibold text-mb-forest">
                      Service Hours:
                    </span>{" "}
                    {BUSINESS_CONFIG.hours}
                  </p>
                  <p>
                    <span className="font-semibold text-mb-forest">
                      Phone / WhatsApp:
                    </span>{" "}
                    {BUSINESS_CONFIG.contactPhone}
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 bg-mb-cream/40">
                {BUSINESS_CONFIG.googleMapsEmbedUrl ? (
                  <iframe
                    src={BUSINESS_CONFIG.googleMapsEmbedUrl}
                    title="MuscleBuddy Location Map"
                    className="w-full h-full min-h-[300px] border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                ) : (
                  <div className="h-full min-h-[300px] p-8 flex flex-col items-center justify-center text-center">
                    <div className="h-14 w-14 rounded-2xl bg-mb-tint border border-mb-leaf/40 text-mb-forest flex items-center justify-center mb-4">
                      <MapPin className="h-7 w-7 text-mb-green" />
                    </div>
                    <Badge variant="leaf" className="mb-3">
                      Map Placeholder
                    </Badge>
                    <h3 className="font-heading text-lg font-bold text-mb-forest">
                      {BUSINESS_CONFIG.address}
                    </h3>
                    <p className="mt-2 text-xs sm:text-sm text-mb-muted max-w-md leading-relaxed">
                      Exact storefront pin and Google Maps embed will appear
                      here once the final shop coordinates are confirmed.
                    </p>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </section>

        {/* Frequently Asked Questions */}
        <section className="py-12 md:py-16 bg-mb-white border-t border-b border-mb-border">
          <div className="mb-container max-w-4xl space-y-8">
            <div className="text-center space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-heading font-bold uppercase tracking-wider text-mb-green">
                <HelpCircle className="h-4 w-4" />
                Quick Answers
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-mb-forest">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {CONTACT_FAQS.map((item) => (
                <Card key={item.q} padding="md" className="space-y-2">
                  <h3 className="font-heading text-sm font-bold text-mb-forest">
                    {item.q}
                  </h3>
                  <p className="text-xs sm:text-sm text-mb-muted leading-relaxed">
                    {item.a}
                  </p>
                </Card>
              ))}
            </div>

            <div className="text-center text-xs text-mb-muted">
              Looking for policy details? Read our{" "}
              <Link href="/refund-policy" className="text-mb-forest font-semibold underline">
                Refund &amp; Cancellation Policy
              </Link>{" "}
              or{" "}
              <Link href="/terms-and-conditions" className="text-mb-forest font-semibold underline">
                Terms &amp; Conditions
              </Link>
              .
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
