"use client";

import { useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  QrCode,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CHECKOUT_CONFIG } from "@/config/checkoutConfig";
import type { DatabaseOrder } from "@/types";

interface UpiPaymentSectionProps {
  order: DatabaseOrder;
  onPaymentSubmitted: (result: {
    order: DatabaseOrder;
    adminEmailNotification?: { sent: boolean; skipped?: boolean; error?: string };
  }) => void;
}

function getLocalDateTimeDefault(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
}

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export function UpiPaymentSection({
  order,
  onPaymentSubmitted,
}: UpiPaymentSectionProps) {
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [customerName, setCustomerName] = useState(order.customer_name);
  const [customerPhone, setCustomerPhone] = useState(order.customer_phone);
  const [utrNumber, setUtrNumber] = useState("");
  const [paymentDateTime, setPaymentDateTime] = useState(
    getLocalDateTimeDefault
  );
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(CHECKOUT_CONFIG.upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2500);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setScreenshotFile(null);
      return;
    }
    if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
      setErrorMessage(
        "Invalid screenshot format. Please upload JPG, JPEG, PNG, or WEBP."
      );
      e.target.value = "";
      setScreenshotFile(null);
      return;
    }
    if (file.size > CHECKOUT_CONFIG.maxScreenshotBytes) {
      setErrorMessage("Payment screenshot must be 3 MB or smaller.");
      e.target.value = "";
      setScreenshotFile(null);
      return;
    }
    setErrorMessage(null);
    setScreenshotFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedUtr = utrNumber.trim();
    if (!/^[A-Za-z0-9_-]{6,40}$/.test(trimmedUtr)) {
      setErrorMessage(
        "Please enter a valid UPI Transaction ID / UTR (6–40 letters or digits)."
      );
      return;
    }
    if (customerName.trim().length < 2) {
      setErrorMessage("Please enter your full name.");
      return;
    }
    if (customerPhone.replace(/\D/g, "").length < 10) {
      setErrorMessage("Please enter a valid 10-digit phone number.");
      return;
    }
    if (!paymentDateTime) {
      setErrorMessage("Please select the payment date and time.");
      return;
    }
    if (!confirmed) {
      setErrorMessage(
        "Please tick the confirmation checkbox before submitting payment details."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("orderId", order.id);
      formData.append("customerName", customerName.trim());
      formData.append("customerPhone", customerPhone.trim());
      formData.append("utrNumber", trimmedUtr);
      formData.append("paymentDateTime", new Date(paymentDateTime).toISOString());
      formData.append("confirmed", "true");
      if (screenshotFile) {
        formData.append("screenshot", screenshotFile);
      }

      const res = await fetch("/api/payments/submit", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as {
        error?: string;
        ok?: boolean;
        order?: DatabaseOrder;
        adminEmailNotification?: { sent: boolean; skipped?: boolean; error?: string };
      };

      if (!res.ok || !data.ok || !data.order) {
        setErrorMessage(data.error ?? "Unable to submit payment details.");
        return;
      }

      onPaymentSubmitted({
        order: data.order,
        adminEmailNotification: data.adminEmailNotification,
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Network error submitting payment details."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Status Banner */}
      <Card padding="md" className="bg-mb-tint/70 border-mb-leaf/40">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-mb-forest text-mb-white flex items-center justify-center shrink-0">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-heading font-bold uppercase tracking-wider text-mb-green">
                Order {order.order_number} Created &bull; Step 2 of 2
              </p>
              <h1 className="font-heading text-xl sm:text-2xl font-bold text-mb-forest">
                Complete UPI QR Payment
              </h1>
            </div>
          </div>
          <Badge variant="neutral" className="bg-amber-50 text-amber-900 border-amber-300">
            {order.payment_status === "REJECTED"
              ? "Payment Rejected – Resubmit Details"
              : "Awaiting UPI Payment"}
          </Badge>
        </div>
      </Card>

      {order.payment_status === "REJECTED" && order.rejection_reason && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-heading text-sm font-bold text-red-950">
              Previous payment submission could not be verified
            </p>
            <p className="text-xs text-red-900 mt-0.5">
              Reason: {order.rejection_reason}. Please verify your UTR and submit
              the correct payment details below.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: MuscleBuddy UPI QR Code & Instructions */}
        <Card padding="lg" className="lg:col-span-5 space-y-5 text-center">
          <div>
            <p className="text-xs font-heading font-bold uppercase tracking-wider text-mb-green">
              Scan &amp; Pay via Any UPI App
            </p>
            <p className="font-heading text-3xl font-extrabold text-mb-forest mt-1">
              ₹{order.total_amount}
            </p>
            <p className="text-xs text-mb-muted mt-1">
              Supported: Google Pay, PhonePe, Paytm, BHIM &amp; all UPI apps
            </p>
          </div>

          {/* Prominent QR Image */}
          <div className="mx-auto max-w-[260px] rounded-2xl border-2 border-mb-forest/15 bg-mb-white p-3 shadow-sm">
            <Image
              src={CHECKOUT_CONFIG.upiQrImageUrl}
              alt="MuscleBuddy Official UPI QR Code"
              width={260}
              height={320}
              className="w-full h-auto rounded-xl object-contain"
              priority
            />
          </div>

          {/* UPI ID + Copy + Download */}
          <div className="space-y-2.5">
            <div className="rounded-xl bg-mb-cream border border-mb-border px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="text-left min-w-0">
                <p className="text-[11px] text-mb-muted">MuscleBuddy UPI ID</p>
                <p className="font-mono text-sm font-bold text-mb-forest truncate">
                  {CHECKOUT_CONFIG.upiId}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyUpi}
              >
                {copiedUpi ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-mb-green" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </Button>
            </div>

            <a
              href={CHECKOUT_CONFIG.upiQrImageUrl}
              download="MuscleBuddy-UPI-QR.jpg"
              className="block"
            >
              <Button type="button" variant="outline" size="sm" fullWidth>
                <Download className="h-4 w-4" />
                Download QR Code
              </Button>
            </a>
          </div>

          {/* Step-by-step Instructions */}
          <div className="rounded-2xl bg-mb-cream/80 border border-mb-border p-4 text-left space-y-2">
            <p className="font-heading text-xs font-bold uppercase tracking-wider text-mb-forest">
              How to Pay
            </p>
            <ol className="text-xs text-mb-charcoal space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>
                Open GPay, PhonePe, Paytm, or BHIM and scan this QR code (or pay
                to <strong>{CHECKOUT_CONFIG.upiId}</strong>).
              </li>
              <li>
                Enter the <strong>exact amount: ₹{order.total_amount}</strong>.
              </li>
              <li>
                Copy the 12-digit <strong>UPI Transaction ID / UTR</strong> from
                your payment app and submit the form.
              </li>
            </ol>
            <p className="text-[11px] text-mb-muted pt-1 flex items-start gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-mb-green shrink-0 mt-0.5" />
              <span>
                Your order is confirmed only after MuscleBuddy manually verifies
                the payment.
              </span>
            </p>
          </div>
        </Card>

        {/* Right: Payment Details Submission Form */}
        <Card padding="lg" className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="border-b border-mb-border pb-3">
              <h2 className="font-heading text-lg font-bold text-mb-forest">
                Submit Payment Details
              </h2>
              <p className="text-xs text-mb-muted mt-0.5">
                Fill in your UPI transaction reference after completing payment.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-heading font-semibold text-mb-forest mb-1">
                  Order ID
                </label>
                <input
                  type="text"
                  value={order.order_number}
                  readOnly
                  className="w-full h-10 rounded-xl border border-mb-border bg-mb-cream px-3 text-sm font-heading font-bold text-mb-forest cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-heading font-semibold text-mb-forest mb-1">
                  Amount Paid (Fixed)
                </label>
                <input
                  type="text"
                  value={`₹${order.total_amount}`}
                  readOnly
                  className="w-full h-10 rounded-xl border border-mb-border bg-mb-cream px-3 text-sm font-heading font-bold text-mb-forest cursor-not-allowed"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pay-name"
                  className="block text-xs font-heading font-semibold text-mb-forest mb-1"
                >
                  Customer Name *
                </label>
                <input
                  id="pay-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-10 rounded-xl border border-mb-border bg-mb-white px-3 text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-mb-leaf"
                />
              </div>

              <div>
                <label
                  htmlFor="pay-phone"
                  className="block text-xs font-heading font-semibold text-mb-forest mb-1"
                >
                  Phone Number *
                </label>
                <input
                  id="pay-phone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full h-10 rounded-xl border border-mb-border bg-mb-white px-3 text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-mb-leaf"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pay-utr"
                  className="block text-xs font-heading font-semibold text-mb-forest mb-1"
                >
                  UPI Transaction ID / UTR Number *
                </label>
                <input
                  id="pay-utr"
                  type="text"
                  required
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  placeholder="e.g., 434219876543"
                  className="w-full h-10 rounded-xl border border-mb-border bg-mb-white px-3 text-sm font-mono text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-mb-leaf"
                />
              </div>

              <div>
                <label
                  htmlFor="pay-time"
                  className="block text-xs font-heading font-semibold text-mb-forest mb-1"
                >
                  Payment Date &amp; Time *
                </label>
                <input
                  id="pay-time"
                  type="datetime-local"
                  required
                  value={paymentDateTime}
                  onChange={(e) => setPaymentDateTime(e.target.value)}
                  className="w-full h-10 rounded-xl border border-mb-border bg-mb-white px-3 text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-mb-leaf"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="pay-screenshot"
                className="block text-xs font-heading font-semibold text-mb-forest mb-1"
              >
                Payment Screenshot (Optional &bull; JPG, PNG, WEBP &bull; Max 3 MB)
              </label>
              <label
                htmlFor="pay-screenshot"
                className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-mb-border bg-mb-cream/60 px-3.5 py-2.5 text-xs text-mb-charcoal hover:border-mb-green cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Upload className="h-4 w-4 text-mb-green shrink-0" />
                  <span className="truncate">
                    {screenshotFile
                      ? screenshotFile.name
                      : "Choose screenshot image (optional)"}
                  </span>
                </span>
                <span className="text-[11px] font-semibold text-mb-green shrink-0">
                  Browse
                </span>
              </label>
              <input
                id="pay-screenshot"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </div>

            <label className="flex items-start gap-2.5 rounded-xl bg-mb-cream/70 border border-mb-border p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-mb-forest shrink-0"
              />
              <span className="text-xs text-mb-charcoal leading-relaxed">
                I confirm that I have completed the UPI payment and the
                information submitted above is correct.
              </span>
            </label>

            {errorMessage && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800 font-medium flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting Payment Details...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-5 w-5" />
                  Submit Payment Details
                </>
              )}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
