import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  CopyCheck,
  Mail,
  MessageCircle,
  RefreshCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Card } from "@/components/ui/Card";
import { BUSINESS_CONFIG } from "@/config/businessConfig";

export const metadata: Metadata = {
  title: `Refund & Cancellation Policy | ${BUSINESS_CONFIG.brandName}`,
  description:
    "Understand MuscleBuddy's cancellation window before food preparation starts and how manual UPI QR refunds are verified and processed.",
  alternates: {
    canonical: `${BUSINESS_CONFIG.siteUrl}/refund-policy`,
  },
};

const REFUND_SCENARIOS = [
  {
    title: "Order Cancelled Before Prep",
    badge: "Eligible",
    badgeTone: "bg-mb-tint text-mb-forest",
    icon: CheckCircle2,
    description:
      "If you request cancellation before our kitchen begins preparing your meal and your UPI payment was already received, you are eligible for a manual refund after verification.",
  },
  {
    title: "Payment Received, Order Rejected",
    badge: "Eligible",
    badgeTone: "bg-mb-tint text-mb-forest",
    icon: XCircle,
    description:
      "If your payment reached our account but your order cannot be fulfilled (for example, due to item unavailability or an issue outside your control), a manual refund will be issued after verification.",
  },
  {
    title: "Duplicate UPI Payments",
    badge: "Eligible",
    badgeTone: "bg-mb-tint text-mb-forest",
    icon: CopyCheck,
    description:
      "If you accidentally paid twice for the same order, share both UTR references with our support team. Once both transactions are confirmed, the duplicate amount is refunded manually.",
  },
  {
    title: "Incorrect or Unverified UTR",
    badge: "Verification Required",
    badgeTone: "bg-mb-cream text-mb-forest",
    icon: AlertTriangle,
    description:
      "Orders with missing, invalid, or unverified UTR numbers are not approved for preparation. No refund is issued unless a matching incoming payment is actually verified in our account.",
  },
];

const REQUIRED_REQUEST_DETAILS = [
  "Your Order ID",
  "Customer full name",
  "Registered phone number",
  "Submitted UPI transaction ID / UTR reference",
  "Brief reason for cancellation or refund request",
];

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-mb-charcoal">
      <Navbar />

      <main className="flex-1">
        {/* Warm Cream Split Hero + Quick Refund Request Card */}
        <section className="bg-mb-cream border-b border-mb-border py-10 sm:py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Hero Copy */}
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-mb-border text-xs font-semibold text-mb-forest mb-4">
                  <RefreshCcw className="w-3.5 h-3.5 text-mb-secondary" />
                  <span>Manual Verification &amp; Fair Cancellations</span>
                </div>

                <h1 className="font-heading text-3xl sm:text-4xl lg:text-[42px] font-bold text-mb-forest leading-tight">
                  Refund &amp; Cancellation Policy
                </h1>

                <p className="mt-4 text-sm sm:text-base text-mb-charcoal/85 leading-relaxed">
                  At {BUSINESS_CONFIG.brandName}, meals are prepared fresh to
                  order. Because we accept direct UPI QR payments without an
                  automated payment gateway, every cancellation and refund
                  request is reviewed and processed manually by our team after
                  verifying your transaction details.
                </p>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-white rounded-xl border border-mb-border p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-mb-secondary">
                      Cancellation Window
                    </p>
                    <p className="mt-1 text-sm font-bold text-mb-forest">
                      Before food preparation starts
                    </p>
                  </div>
                  <div className="bg-white rounded-xl border border-mb-border p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-mb-secondary">
                      Refund Method
                    </p>
                    <p className="mt-1 text-sm font-bold text-mb-forest">
                      Manual transfer after verification
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs text-mb-charcoal/65">
                  Last updated: {BUSINESS_CONFIG.policyLastUpdated} • Support
                  Hours: {BUSINESS_CONFIG.hours}
                </p>
              </div>

              {/* Right Quick Refund Request Card */}
              <div className="lg:col-span-5">
                <Card
                  padding="lg"
                  className="border-mb-forest/20 bg-white shadow-sm"
                >
                  <h2 className="font-heading text-lg font-bold text-mb-forest">
                    Quick Refund / Cancellation Request
                  </h2>
                  <p className="mt-1.5 text-xs sm:text-sm text-mb-charcoal/80">
                    Contact us immediately with these 5 details so our team can
                    locate your order before preparation begins:
                  </p>

                  <ul className="mt-4 space-y-2 text-xs sm:text-sm text-mb-charcoal/90">
                    {REQUIRED_REQUEST_DETAILS.map((item, idx) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-mb-tint text-mb-forest text-xs font-bold shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
                    <a
                      href={BUSINESS_CONFIG.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-mb-forest hover:bg-mb-secondary text-white font-semibold text-sm px-4 py-2.5 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      WhatsApp Support
                    </a>
                    <a
                      href={`mailto:${BUSINESS_CONFIG.contactEmail}`}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-mb-forest text-mb-forest hover:bg-mb-tint font-semibold text-sm px-4 py-2.5 transition-colors"
                    >
                      <Mail className="w-4 h-4" />
                      Email Support
                    </a>
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* 2x2 Scenario Cards Grid */}
        <section className="py-10 sm:py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-7">
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-mb-forest">
                Refund Eligibility Scenarios
              </h2>
              <p className="mt-2 text-sm text-mb-charcoal/80">
                How different payment and order situations are handled by our
                verification team.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {REFUND_SCENARIOS.map((scenario) => {
                const Icon = scenario.icon;
                return (
                  <Card
                    key={scenario.title}
                    padding="lg"
                    className="border-mb-border flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <div className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-mb-cream text-mb-forest">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full ${scenario.badgeTone}`}
                        >
                          {scenario.badge}
                        </span>
                      </div>
                      <h3 className="font-heading text-lg font-bold text-mb-forest">
                        {scenario.title}
                      </h3>
                      <p className="mt-2 text-sm text-mb-charcoal/85 leading-relaxed">
                        {scenario.description}
                      </p>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Detailed Policy Rules: Cancellation Cut-Off & Manual Processing */}
        <section className="bg-mb-tint/45 border-t border-mb-border py-10 sm:py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card padding="lg" className="border-mb-border bg-white">
                <div className="flex items-center gap-2.5 mb-3">
                  <Ban className="w-5 h-5 text-mb-secondary" />
                  <h2 className="font-heading text-lg font-bold text-mb-forest">
                    Non-Cancellable Orders Once Preparation Starts
                  </h2>
                </div>
                <p className="text-sm text-mb-charcoal/85 leading-relaxed">
                  Because {BUSINESS_CONFIG.brandName} prepares fresh, healthy
                  food per order, cancellations cannot be accepted once food
                  preparation has started. Please verify your items, quantity,
                  and pickup or delivery details carefully before submitting
                  your order.
                </p>
              </Card>

              <Card padding="lg" className="border-mb-border bg-white">
                <div className="flex items-center gap-2.5 mb-3">
                  <ShieldCheck className="w-5 h-5 text-mb-secondary" />
                  <h2 className="font-heading text-lg font-bold text-mb-forest">
                    Manual Refund Verification &amp; Processing
                  </h2>
                </div>
                <p className="text-sm text-mb-charcoal/85 leading-relaxed">
                  {BUSINESS_CONFIG.brandName} does not issue automated instant
                  refunds through a third-party gateway. Every refund request is
                  checked against our bank/UPI statement using your Order ID and
                  UTR reference before a manual refund is initiated.
                </p>
                <div className="mt-4 rounded-xl bg-mb-cream border border-mb-border p-3.5 text-xs sm:text-sm text-mb-charcoal/85">
                  <strong className="text-mb-forest">
                    Refund Timeline &amp; Destination Note:
                  </strong>{" "}
                  Exact refund turnaround times and destination UPI/bank
                  details are confirmed directly by our support team during
                  manual verification for your specific case.
                </div>
              </Card>
            </div>

            {/* Support Hours & Cross-Links */}
            <Card padding="lg" className="border-mb-border bg-white">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-mb-secondary">
                    <Clock className="w-4 h-4" />
                    <span>Support Hours: {BUSINESS_CONFIG.hours}</span>
                  </div>
                  <h2 className="mt-1 font-heading text-lg font-bold text-mb-forest">
                    Need help with an active order or refund?
                  </h2>
                  <p className="mt-1 text-sm text-mb-charcoal/80">
                    Reach us on WhatsApp at{" "}
                    <a
                      href={BUSINESS_CONFIG.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-mb-secondary font-medium underline hover:text-mb-forest"
                    >
                      {BUSINESS_CONFIG.contactPhone}
                    </a>{" "}
                    or email{" "}
                    <a
                      href={`mailto:${BUSINESS_CONFIG.contactEmail}`}
                      className="text-mb-secondary font-medium underline hover:text-mb-forest"
                    >
                      {BUSINESS_CONFIG.contactEmail}
                    </a>
                    .
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 text-xs font-semibold">
                  <Link
                    href="/terms-and-conditions"
                    className="px-4 py-2 rounded-lg border border-mb-border hover:bg-mb-cream text-mb-forest transition-colors"
                  >
                    Read Terms &amp; Conditions
                  </Link>
                  <Link
                    href="/privacy-policy"
                    className="px-4 py-2 rounded-lg border border-mb-border hover:bg-mb-cream text-mb-forest transition-colors"
                  >
                    Read Privacy Policy
                  </Link>
                </div>
              </div>
            </Card>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
