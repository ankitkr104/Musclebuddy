import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  FileCheck2,
  MapPin,
  QrCode,
  Scale,
  ShieldAlert,
  ShoppingBag,
  Utensils,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Card } from "@/components/ui/Card";
import { BUSINESS_CONFIG } from "@/config/businessConfig";

export const metadata: Metadata = {
  title: `Terms & Conditions | ${BUSINESS_CONFIG.brandName}`,
  description:
    "Read the Terms & Conditions for ordering healthy meals from MuscleBuddy near IIT Patna, including UPI QR payments, manual verification, pickup, and delivery.",
  alternates: {
    canonical: `${BUSINESS_CONFIG.siteUrl}/terms-and-conditions`,
  },
};

const WORKFLOW_STEPS = [
  {
    step: "1",
    title: "Select Menu",
    detail: "Choose your meals and add items to your cart.",
    icon: ShoppingBag,
  },
  {
    step: "2",
    title: "Submit Details",
    detail: "Enter pickup or delivery details near IIT Patna.",
    icon: MapPin,
  },
  {
    step: "3",
    title: "Pay via UPI QR",
    detail: "Scan the MuscleBuddy UPI QR and pay the exact total.",
    icon: QrCode,
  },
  {
    step: "4",
    title: "Submit UTR",
    detail: "Enter your UPI transaction reference (UTR) on checkout.",
    icon: FileCheck2,
  },
  {
    step: "5",
    title: "Manual Verification",
    detail: "Our team verifies payment before approving & preparing.",
    icon: CheckCircle2,
  },
];

const QUICK_JUMPS = [
  { label: "Ordering & Hours", href: "#ordering" },
  { label: "UPI QR Payments", href: "#payments" },
  { label: "Pickup & Delivery", href: "#fulfillment" },
  { label: "Cancellations", href: "#cancellations" },
  { label: "Contact", href: "#contact" },
];

export default function TermsAndConditionsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-mb-charcoal">
      <Navbar />

      <main className="flex-1">
        {/* Deep Forest Green Hero */}
        <section className="bg-mb-forest text-mb-white pt-10 pb-12 sm:pt-14 sm:pb-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-mb-leaf mb-4">
              <Scale className="w-4 h-4" />
              <span>Service Rulebook &amp; Ordering Terms</span>
            </div>

            <div className="max-w-3xl">
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-[42px] font-bold leading-tight text-white">
                Terms &amp; Conditions
              </h1>
              <p className="mt-4 text-sm sm:text-base text-white/85 leading-relaxed">
                These Terms &amp; Conditions govern your use of the{" "}
                {BUSINESS_CONFIG.brandName} website and healthy-food ordering
                service. By placing an order, you agree to our manual UPI QR
                payment verification workflow, operating hours, and fulfillment
                rules.
              </p>
              <p className="mt-3 text-xs text-white/70">
                Last updated: {BUSINESS_CONFIG.policyLastUpdated} • Service
                Hours: {BUSINESS_CONFIG.hours}
              </p>
            </div>

            {/* Quick Jump Pills */}
            <nav
              aria-label="Terms sections"
              className="mt-7 flex flex-wrap gap-2.5"
            >
              {QUICK_JUMPS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        </section>

        {/* Visual 5-Step Order & Approval Workflow Banner */}
        <section className="bg-mb-cream border-b border-mb-border py-8 sm:py-10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
              <div>
                <h2 className="font-heading text-lg sm:text-xl font-bold text-mb-forest">
                  How Ordering &amp; Payment Verification Works
                </h2>
                <p className="text-xs sm:text-sm text-mb-charcoal/75">
                  Every order follows this 5-step process—no automated payment
                  gateway is used.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-mb-forest bg-white px-3 py-1.5 rounded-full border border-mb-border self-start sm:self-auto">
                <Clock className="w-3.5 h-3.5 text-mb-secondary" />
                {BUSINESS_CONFIG.hours}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {WORKFLOW_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="bg-white rounded-xl border border-mb-border p-4 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-mb-forest text-white text-xs font-bold">
                        {item.step}
                      </span>
                      <Icon className="w-4 h-4 text-mb-secondary" />
                    </div>
                    <h3 className="font-heading text-sm font-bold text-mb-forest">
                      {item.title}
                    </h3>
                    <p className="text-xs text-mb-charcoal/80 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Numbered Rulebook Sections */}
        <section className="py-10 sm:py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            {/* 01 & 02 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card padding="lg" className="border-mb-border">
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-heading text-xs font-bold px-2.5 py-1 rounded-md bg-mb-tint text-mb-forest">
                    01
                  </span>
                  <h2 className="font-heading text-lg font-bold text-mb-forest">
                    Introduction &amp; Acceptance of Terms
                  </h2>
                </div>
                <p className="text-sm text-mb-charcoal/85 leading-relaxed">
                  {BUSINESS_CONFIG.brandName} is a healthy-food startup operating
                  near {BUSINESS_CONFIG.address}. By browsing our menu, creating
                  an account, or submitting an order on this website, you agree
                  to be bound by these Terms &amp; Conditions, our{" "}
                  <Link
                    href="/privacy-policy"
                    className="text-mb-secondary font-medium underline hover:text-mb-forest"
                  >
                    Privacy Policy
                  </Link>
                  , and our{" "}
                  <Link
                    href="/refund-policy"
                    className="text-mb-secondary font-medium underline hover:text-mb-forest"
                  >
                    Refund &amp; Cancellation Policy
                  </Link>
                  .
                </p>
              </Card>

              <Card padding="lg" className="border-mb-border">
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-heading text-xs font-bold px-2.5 py-1 rounded-md bg-mb-tint text-mb-forest">
                    02
                  </span>
                  <h2 className="font-heading text-lg font-bold text-mb-forest">
                    Eligibility &amp; Account Usage
                  </h2>
                </div>
                <p className="text-sm text-mb-charcoal/85 leading-relaxed">
                  You must provide accurate contact information—including your
                  name, phone number, email address, and delivery address (when
                  ordering delivery)—so we can verify payments and coordinate
                  order fulfillment. You are responsible for maintaining the
                  confidentiality of your account credentials.
                </p>
              </Card>
            </div>

            {/* 03 & 04 */}
            <div
              id="ordering"
              className="grid grid-cols-1 md:grid-cols-2 gap-6 scroll-mt-24"
            >
              <Card padding="lg" className="border-mb-border">
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-heading text-xs font-bold px-2.5 py-1 rounded-md bg-mb-tint text-mb-forest">
                    03
                  </span>
                  <h2 className="font-heading text-lg font-bold text-mb-forest">
                    Menu Items, Pricing &amp; Operating Hours
                  </h2>
                </div>
                <ul className="space-y-2 text-sm text-mb-charcoal/85 leading-relaxed list-disc pl-5">
                  <li>
                    Orders are accepted daily during our operating hours:{" "}
                    <strong>{BUSINESS_CONFIG.hours}</strong>.
                  </li>
                  <li>
                    All menu prices are listed in Indian Rupees (INR) and are
                    subject to item availability.
                  </li>
                  <li>
                    Portion sizes, ingredients, and menu availability may be
                    updated without prior notice based on fresh ingredient
                    supply.
                  </li>
                </ul>
              </Card>

              <Card padding="lg" className="border-mb-border">
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-heading text-xs font-bold px-2.5 py-1 rounded-md bg-mb-tint text-mb-forest">
                    04
                  </span>
                  <h2 className="font-heading text-lg font-bold text-mb-forest">
                    Placing Orders &amp; Accuracy of Details
                  </h2>
                </div>
                <p className="text-sm text-mb-charcoal/85 leading-relaxed">
                  Please review your cart items, quantities, fulfillment mode
                  (pickup or delivery), phone number, and delivery address
                  carefully before submitting. Incorrect phone numbers or
                  incomplete addresses near IIT Patna may delay verification or
                  delivery.
                </p>
              </Card>
            </div>

            {/* 05 & 06 */}
            <div
              id="payments"
              className="grid grid-cols-1 md:grid-cols-2 gap-6 scroll-mt-24"
            >
              <Card
                padding="lg"
                className="border-mb-border bg-mb-tint/40"
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-heading text-xs font-bold px-2.5 py-1 rounded-md bg-mb-forest text-white">
                    05
                  </span>
                  <h2 className="font-heading text-lg font-bold text-mb-forest">
                    UPI QR Code Payments &amp; Manual Verification
                  </h2>
                </div>
                <ul className="space-y-2 text-sm text-mb-charcoal/85 leading-relaxed list-disc pl-5">
                  <li>
                    {BUSINESS_CONFIG.brandName} currently accepts payments
                    directly via the official UPI QR code displayed on checkout.
                  </li>
                  <li>
                    Customers must pay the exact order total and submit a valid
                    UPI transaction ID / UTR reference (and optional screenshot)
                    on the checkout form.
                  </li>
                  <li>
                    <strong>No instant automated verification:</strong>{" "}
                    Submitting payment details places your order under review.
                    An admin manually checks and verifies the payment before
                    the order is approved.
                  </li>
                </ul>
              </Card>

              <Card padding="lg" className="border-mb-border">
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-heading text-xs font-bold px-2.5 py-1 rounded-md bg-mb-tint text-mb-forest">
                    06
                  </span>
                  <h2 className="font-heading text-lg font-bold text-mb-forest">
                    Order Approval, Preparation &amp; Rejection
                  </h2>
                </div>
                <ul className="space-y-2 text-sm text-mb-charcoal/85 leading-relaxed list-disc pl-5">
                  <li>
                    Food preparation begins only after payment is verified and
                    the order is approved by our team.
                  </li>
                  <li>
                    We reserve the right to reject or cancel an order if the
                    submitted UTR is invalid, duplicated, unpaid, or does not
                    match the order amount, or if an item becomes unavailable.
                  </li>
                  <li>
                    When an order is approved or completed, customers receive an
                    update via email.
                  </li>
                </ul>
              </Card>
            </div>

            {/* 07 Pickup & Delivery */}
            <div id="fulfillment" className="scroll-mt-24">
              <Card padding="lg" className="border-mb-border">
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-heading text-xs font-bold px-2.5 py-1 rounded-md bg-mb-tint text-mb-forest">
                    07
                  </span>
                  <h2 className="font-heading text-lg font-bold text-mb-forest">
                    Pickup &amp; Delivery Terms
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm text-mb-charcoal/85 leading-relaxed">
                  <div>
                    <h3 className="font-semibold text-mb-forest mb-1 flex items-center gap-1.5">
                      <Utensils className="w-4 h-4 text-mb-secondary" />
                      Pickup Orders
                    </h3>
                    <p>
                      Pickup orders can be collected from our location at{" "}
                      {BUSINESS_CONFIG.address} once your order status is ready.
                    </p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-mb-forest mb-1 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-mb-secondary" />
                      Local Delivery
                    </h3>
                    <p>
                      Delivery is available in areas near IIT Patna. Please
                      ensure you are reachable on your submitted phone number
                      during delivery.
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-xl bg-mb-cream border border-mb-border p-4 text-xs sm:text-sm text-mb-charcoal/85">
                  <strong className="text-mb-forest">
                    Delivery Coverage, Charges &amp; Timing Note:
                  </strong>{" "}
                  Exact delivery radius limits, any applicable delivery fees,
                  and estimated preparation or delivery durations depend on
                  order volume and location. Please confirm directly via
                  WhatsApp ({BUSINESS_CONFIG.whatsappDisplay}) if you are
                  ordering from an outer area near Bihta / IIT Patna.
                </div>
              </Card>
            </div>

            {/* 08 & 09 */}
            <div
              id="cancellations"
              className="grid grid-cols-1 md:grid-cols-2 gap-6 scroll-mt-24"
            >
              <Card padding="lg" className="border-mb-border">
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-heading text-xs font-bold px-2.5 py-1 rounded-md bg-mb-tint text-mb-forest">
                    08
                  </span>
                  <h2 className="font-heading text-lg font-bold text-mb-forest">
                    Cancellations &amp; Refunds
                  </h2>
                </div>
                <p className="text-sm text-mb-charcoal/85 leading-relaxed">
                  Customers may request an order cancellation before food
                  preparation starts. Once preparation has started, orders
                  cannot be cancelled. Eligible refunds are handled manually
                  after verification. Read the full details on our{" "}
                  <Link
                    href="/refund-policy"
                    className="text-mb-secondary font-semibold underline hover:text-mb-forest"
                  >
                    Refund &amp; Cancellation Policy
                  </Link>{" "}
                  page.
                </p>
              </Card>

              <Card padding="lg" className="border-mb-border">
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-heading text-xs font-bold px-2.5 py-1 rounded-md bg-mb-tint text-mb-forest">
                    09
                  </span>
                  <h2 className="font-heading text-lg font-bold text-mb-forest">
                    Prohibited Conduct &amp; Misuse
                  </h2>
                </div>
                <p className="text-sm text-mb-charcoal/85 leading-relaxed">
                  You agree not to submit fabricated UTR numbers, altered
                  payment screenshots, false contact details, or automated/spam
                  orders. Any fraudulent payment submission may result in
                  immediate order rejection and account suspension.
                </p>
              </Card>
            </div>

            {/* 10 & 11 */}
            <div
              id="contact"
              className="grid grid-cols-1 md:grid-cols-2 gap-6 scroll-mt-24"
            >
              <Card padding="lg" className="border-mb-border">
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-heading text-xs font-bold px-2.5 py-1 rounded-md bg-mb-tint text-mb-forest">
                    10
                  </span>
                  <h2 className="font-heading text-lg font-bold text-mb-forest">
                    Limitation of Liability &amp; Updates
                  </h2>
                </div>
                <p className="text-sm text-mb-charcoal/85 leading-relaxed">
                  As a developing local healthy-food startup,{" "}
                  {BUSINESS_CONFIG.brandName} strives to keep menu availability,
                  pricing, and service hours accurate, but does not guarantee
                  uninterrupted website uptime. We may update these Terms &amp;
                  Conditions at any time by posting the revised version on this
                  page.
                </p>
              </Card>

              <Card
                padding="lg"
                className="border-mb-forest/20 bg-mb-forest text-white"
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-heading text-xs font-bold px-2.5 py-1 rounded-md bg-white/15 text-mb-leaf">
                    11
                  </span>
                  <h2 className="font-heading text-lg font-bold text-white">
                    Contact &amp; Support
                  </h2>
                </div>
                <p className="text-sm text-white/85 leading-relaxed mb-4">
                  Questions about these Terms &amp; Conditions or an active
                  order? Reach our team directly during operating hours (
                  {BUSINESS_CONFIG.hours}).
                </p>
                <div className="space-y-1.5 text-sm text-white/90">
                  <p>
                    <strong>WhatsApp / Phone:</strong>{" "}
                    <a
                      href={BUSINESS_CONFIG.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline text-mb-leaf hover:text-white"
                    >
                      {BUSINESS_CONFIG.contactPhone}
                    </a>
                  </p>
                  <p>
                    <strong>Email:</strong>{" "}
                    <a
                      href={`mailto:${BUSINESS_CONFIG.contactEmail}`}
                      className="underline text-mb-leaf hover:text-white"
                    >
                      {BUSINESS_CONFIG.contactEmail}
                    </a>
                  </p>
                  <p>
                    <strong>Address:</strong> {BUSINESS_CONFIG.address}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-white/15 flex items-center gap-2 text-xs text-white/75">
                  <ShieldAlert className="w-4 h-4 text-mb-leaf shrink-0" />
                  <span>
                    Please keep your Order ID and UTR ready when contacting
                    support.
                  </span>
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
