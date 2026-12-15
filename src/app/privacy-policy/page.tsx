import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Cookie,
  Database,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Card } from "@/components/ui/Card";
import { BUSINESS_CONFIG } from "@/config/businessConfig";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Learn how MuscleBuddy collects, uses, stores, and protects customer information when you browse our menu or place an order.",
  alternates: {
    canonical: `${BUSINESS_CONFIG.siteUrl}/privacy-policy`,
  },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-mb-cream">
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* Soft Green-Tint Trust Hero */}
        <section className="bg-mb-tint border-b border-mb-border py-12 md:py-16">
          <div className="mb-container max-w-5xl space-y-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-mb-green hover:text-mb-forest"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full bg-mb-white border border-mb-leaf/45 px-3.5 py-1 text-xs font-heading font-bold uppercase tracking-wider text-mb-forest">
                  <ShieldCheck className="h-3.5 w-3.5 text-mb-green" />
                  Privacy &amp; Data Protection
                </span>
                <h1 className="font-heading text-3xl sm:text-5xl font-extrabold text-mb-forest">
                  Privacy Policy
                </h1>
                <p className="text-base text-mb-charcoal/80 leading-relaxed">
                  How <strong>{BUSINESS_CONFIG.brandName}</strong> collects,
                  uses, stores, and safeguards your personal, order, and UPI
                  payment reference details.
                </p>
              </div>

              <div className="inline-flex items-center gap-2 text-xs font-medium text-mb-forest bg-mb-white border border-mb-border rounded-full px-4 py-2 shrink-0 self-start md:self-auto">
                <Calendar className="h-3.5 w-3.5 text-mb-green" />
                Last Updated: {BUSINESS_CONFIG.policyLastUpdated}
              </div>
            </div>

            {/* 3-Card Trust Promise Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <Card padding="md" className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-xl bg-mb-tint text-mb-green flex items-center justify-center shrink-0">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-heading text-sm font-bold text-mb-forest">
                    Zero Sensitive Bank Data
                  </p>
                  <p className="text-xs text-mb-muted mt-0.5">
                    We never collect card numbers, UPI PINs, bank passwords, or
                    OTPs.
                  </p>
                </div>
              </Card>

              <Card padding="md" className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-xl bg-mb-tint text-mb-green flex items-center justify-center shrink-0">
                  <Database className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-heading text-sm font-bold text-mb-forest">
                    Private Screenshot Bucket
                  </p>
                  <p className="text-xs text-mb-muted mt-0.5">
                    Optional payment screenshots are stored privately, not
                    publicly.
                  </p>
                </div>
              </Card>

              <Card padding="md" className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-xl bg-mb-tint text-mb-green flex items-center justify-center shrink-0">
                  <UserCheck className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-heading text-sm font-bold text-mb-forest">
                    No Data Selling
                  </p>
                  <p className="text-xs text-mb-muted mt-0.5">
                    We never sell or rent your personal details to advertisers.
                  </p>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* Main Content */}
        <section className="py-12 md:py-16">
          <div className="mb-container max-w-5xl space-y-8">
            {/* A. Introduction */}
            <Card padding="lg" className="space-y-3">
              <h2 className="font-heading text-xl font-bold text-mb-forest">
                A. Introduction
              </h2>
              <p className="text-sm sm:text-[15px] text-mb-charcoal leading-relaxed">
                <strong>{BUSINESS_CONFIG.brandName}</strong> is a newly
                developing healthy-food startup operating near{" "}
                {BUSINESS_CONFIG.address}. This Privacy Policy explains how we
                collect, use, store, and protect information when you visit our
                website, sign in, or place an order for pickup or delivery. By
                using our website and ordering services, you agree to the
                practices described below.
              </p>
            </Card>

            {/* B. Information We Collect (3-Column Cards) */}
            <div className="space-y-4">
              <h2 className="font-heading text-2xl font-bold text-mb-forest">
                B. Information We Collect
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <Card padding="md" className="space-y-2.5">
                  <span className="inline-block text-[11px] font-heading font-bold uppercase tracking-wider text-mb-green bg-mb-tint px-2.5 py-0.5 rounded-full">
                    Personal Info
                  </span>
                  <ul className="list-disc pl-4 space-y-1 text-sm text-mb-charcoal">
                    <li>Full name</li>
                    <li>Phone number</li>
                    <li>Email address</li>
                    <li>Delivery address &amp; landmark</li>
                  </ul>
                </Card>

                <Card padding="md" className="space-y-2.5">
                  <span className="inline-block text-[11px] font-heading font-bold uppercase tracking-wider text-mb-green bg-mb-tint px-2.5 py-0.5 rounded-full">
                    Order Info
                  </span>
                  <ul className="list-disc pl-4 space-y-1 text-sm text-mb-charcoal">
                    <li>Products ordered &amp; quantities</li>
                    <li>Sizes &amp; customizations</li>
                    <li>Order history &amp; status</li>
                    <li>Pickup or delivery preference</li>
                  </ul>
                </Card>

                <Card padding="md" className="space-y-2.5">
                  <span className="inline-block text-[11px] font-heading font-bold uppercase tracking-wider text-mb-green bg-mb-tint px-2.5 py-0.5 rounded-full">
                    Payment Info
                  </span>
                  <ul className="list-disc pl-4 space-y-1 text-sm text-mb-charcoal">
                    <li>Submitted UPI reference / UTR</li>
                    <li>Order amount &amp; status</li>
                    <li>Optional payment screenshot</li>
                    <li>No card, PIN, password, or OTP</li>
                  </ul>
                </Card>
              </div>
            </div>

            {/* C. How We Use Information & D/E Storage & Third-Party */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card padding="lg" className="space-y-3">
                <h2 className="font-heading text-xl font-bold text-mb-forest">
                  C. How We Use Information
                </h2>
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-mb-charcoal">
                  <li>Process and fulfill your food orders</li>
                  <li>Manually verify submitted UPI payment details</li>
                  <li>Contact you regarding order status, pickup, or delivery</li>
                  <li>Handle cancellation and refund requests</li>
                  <li>Respond to support messages via email or WhatsApp</li>
                  <li>Improve website reliability and ordering experience</li>
                </ul>
              </Card>

              <Card padding="lg" className="space-y-3">
                <h2 className="font-heading text-xl font-bold text-mb-forest">
                  D &amp; E. Storage, Security &amp; Third-Party Services
                </h2>
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-mb-charcoal">
                  <li>
                    <strong>Supabase:</strong> Authentication, database tables
                    with Row Level Security (RLS), and private Storage for
                    optional payment screenshots (accessed via short-lived
                    signed links).
                  </li>
                  <li>
                    <strong>Gmail SMTP:</strong> Sends business order alerts and
                    order approval / completion updates.
                  </li>
                  <li>
                    <strong>Website Hosting Provider:</strong> Serves the web
                    application securely over HTTPS when deployed.
                  </li>
                </ul>
              </Card>
            </div>

            {/* F. Retention, G. Rights, H. Cookies, I. Updates */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card padding="lg" className="space-y-3">
                <h2 className="font-heading text-xl font-bold text-mb-forest">
                  F. Data Retention
                </h2>
                <p className="text-sm text-mb-charcoal leading-relaxed">
                  We retain customer account, order, and payment records only as
                  needed for order fulfillment, support, accounting, security,
                  and legal obligations.
                </p>
                <p className="text-xs bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 text-amber-950">
                  <strong>For Business Confirmation:</strong> Exact retention
                  periods for archived orders and payment screenshots are
                  pending final confirmation before public launch.
                </p>

                <h2 className="font-heading text-xl font-bold text-mb-forest pt-3 flex items-center gap-2">
                  <Cookie className="h-5 w-5 text-mb-green" />
                  H. Cookies &amp; Local Storage
                </h2>
                <p className="text-sm text-mb-charcoal leading-relaxed">
                  We use strictly essential session cookies (Supabase Auth) to
                  keep you signed in and browser <code>localStorage</code> to
                  preserve your shopping cart. We do not use advertising
                  trackers or marketing cookies.
                </p>
              </Card>

              <Card padding="lg" className="space-y-3">
                <h2 className="font-heading text-xl font-bold text-mb-forest">
                  G. Customer Rights &amp; I. Policy Updates
                </h2>
                <p className="text-sm text-mb-charcoal leading-relaxed">
                  Subject to applicable Indian laws (including the Digital
                  Personal Data Protection framework), you can contact us to
                  request access, correction, or deletion of your personal
                  information, ask privacy questions, or raise a complaint.
                </p>
                <p className="text-sm text-mb-charcoal leading-relaxed">
                  We may update this Privacy Policy as MuscleBuddy grows, and any
                  changes will be reflected with a new &ldquo;Last Updated&rdquo;
                  date at the top of this page.
                </p>

                {/* J. Contact Box */}
                <div className="mt-4 rounded-2xl bg-mb-tint border border-mb-leaf/40 p-4 space-y-2 text-sm">
                  <p className="font-heading font-bold text-mb-forest">
                    J. Privacy Contact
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
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-mb-green shrink-0" />
                    <span>{BUSINESS_CONFIG.contactPhone} (WhatsApp / Phone)</span>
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
