"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Package,
  Phone,
  QrCode,
  ShieldCheck,
  Store,
  Truck,
  XCircle,
} from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CHECKOUT_CONFIG } from "@/config/checkoutConfig";
import type {
  DatabaseOrder,
  DatabaseOrderItem,
  DatabasePayment,
} from "@/types";

interface DecisionInspectResponse {
  valid: boolean;
  code: number;
  message: string;
  order?: DatabaseOrder;
  items?: DatabaseOrderItem[];
  payment?: DatabasePayment;
  screenshotSignedUrl?: string | null;
}

interface DecisionConfirmResponse {
  ok: boolean;
  message: string;
  order?: DatabaseOrder;
  items?: DatabaseOrderItem[];
  stageManageToken?: string;
  nextStage?: { status: string; label: string } | null;
}

function OrderDecisionContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId")?.trim() ?? "";
  const actionParam = (searchParams.get("action")?.trim() ?? "").toLowerCase();
  const token = searchParams.get("token")?.trim() ?? "";

  const isApprove = actionParam === "approve";
  const isReject = actionParam === "reject";

  const [isLoading, setIsLoading] = useState(true);
  const [inspection, setInspection] = useState<DecisionInspectResponse | null>(
    null
  );
  const [rejectionReason, setRejectionReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [decisionResult, setDecisionResult] =
    useState<DecisionConfirmResponse | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function inspect() {
      if (!orderId || !token || (!isApprove && !isReject)) {
        if (active) {
          setInspection({
            valid: false,
            code: 400,
            message: "Invalid or incomplete approval link.",
          });
          setIsLoading(false);
        }
        return;
      }

      try {
        const res = await fetch(
          `/api/orders/decision?orderId=${encodeURIComponent(
            orderId
          )}&action=${encodeURIComponent(
            actionParam
          )}&token=${encodeURIComponent(token)}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as DecisionInspectResponse;
        if (active) {
          setInspection(data);
        }
      } catch (err) {
        if (active) {
          setInspection({
            valid: false,
            code: 500,
            message:
              err instanceof Error
                ? err.message
                : "Failed to verify order approval link.",
          });
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    inspect();
    return () => {
      active = false;
    };
  }, [orderId, actionParam, token, isApprove, isReject]);

  const handleConfirmDecision = async () => {
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/orders/decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          action: actionParam,
          token,
          rejectionReason: isReject ? rejectionReason.trim() : undefined,
        }),
      });
      const data = (await res.json()) as DecisionConfirmResponse;
      if (!res.ok || !data.ok) {
        setSubmitError(data.message || "Could not complete order decision.");
        if (data.order) {
          setInspection((prev) =>
            prev ? { ...prev, valid: false, order: data.order } : prev
          );
        }
        return;
      }
      setDecisionResult(data);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Network error while submitting decision."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeOrder = decisionResult?.order ?? inspection?.order;
  const activeItems = decisionResult?.items ?? inspection?.items ?? [];

  return (
    <div className="mb-container max-w-2xl">
      {isLoading ? (
        <Card padding="lg" className="text-center py-14 space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-mb-green mx-auto" />
          <p className="text-sm text-mb-muted">
            Verifying secure MuscleBuddy order link...
          </p>
        </Card>
      ) : (
        <Card padding="lg" className="space-y-6">
          {decisionResult?.ok && activeOrder ? (
            <div className="text-center space-y-3 pb-5 border-b border-mb-border">
              <div
                className={`h-16 w-16 rounded-2xl flex items-center justify-center mx-auto ${
                  activeOrder.order_status === "APPROVED"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                {activeOrder.order_status === "APPROVED" ? (
                  <CheckCircle2 className="h-8 w-8" />
                ) : (
                  <XCircle className="h-8 w-8" />
                )}
              </div>
              <Badge
                variant={
                  activeOrder.order_status === "APPROVED" ? "leaf" : "neutral"
                }
                className={
                  activeOrder.order_status === "REJECTED"
                    ? "bg-red-50 text-red-900 border-red-200"
                    : ""
                }
              >
                Order {activeOrder.order_status} • Payment{" "}
                {activeOrder.payment_status}
              </Badge>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-mb-forest">
                {activeOrder.order_status === "APPROVED"
                  ? `Order ${activeOrder.order_number} Approved`
                  : `Order ${activeOrder.order_number} Rejected`}
              </h1>
              <p className="text-sm text-mb-muted max-w-md mx-auto">
                {decisionResult.message} The customer&apos;s My Orders page
                updates automatically via Supabase Realtime.
              </p>
              {activeOrder.rejection_reason && (
                <p className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-xl px-4 py-2 inline-block">
                  Rejection reason: {activeOrder.rejection_reason}
                </p>
              )}
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-5 border-b border-mb-border">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-heading font-bold uppercase tracking-wider text-mb-green mb-1.5">
                    <ShieldCheck className="h-4 w-4" />
                    MuscleBuddy Owner Confirmation
                  </div>
                  <h1 className="font-heading text-2xl font-bold text-mb-forest">
                    {activeOrder
                      ? `Order ${activeOrder.order_number}`
                      : "Order Verification"}
                  </h1>
                </div>

                {activeOrder && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-heading font-bold border ${
                      activeOrder.order_status === "PENDING" ||
                      activeOrder.order_status === "PAYMENT_REVIEW"
                        ? "bg-amber-50 text-amber-900 border-amber-300"
                        : activeOrder.order_status === "APPROVED"
                        ? "bg-emerald-50 text-emerald-900 border-emerald-300"
                        : "bg-red-50 text-red-900 border-red-300"
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    {activeOrder.order_status.replaceAll("_", " ")}
                  </span>
                )}
              </div>

              {/* Invalid / Already Used / Expired Alert */}
              {!inspection?.valid && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-heading text-sm font-bold text-amber-950">
                      Action Unavailable
                    </p>
                    <p className="text-xs text-amber-900 mt-0.5 leading-relaxed">
                      {inspection?.message ??
                        "This approval link is invalid, expired, or has already been used."}
                    </p>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Complete Order Summary */}
          {activeOrder && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-mb-cream/70 border border-mb-border rounded-2xl p-4">
                <div>
                  <p className="text-xs text-mb-muted">Customer Name</p>
                  <p className="font-semibold text-mb-charcoal">
                    {activeOrder.customer_name}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-mb-muted">Phone Number</p>
                  <p className="font-semibold text-mb-charcoal inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-mb-green" />
                    {activeOrder.customer_phone}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-mb-muted">Customer Email</p>
                  <p className="font-medium text-mb-charcoal break-all">
                    {activeOrder.customer_email || "Not provided"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-mb-muted">Order Type</p>
                  <p className="font-semibold text-mb-forest inline-flex items-center gap-1.5">
                    {activeOrder.order_type === "pickup" ? (
                      <Store className="h-3.5 w-3.5 text-mb-green" />
                    ) : (
                      <Truck className="h-3.5 w-3.5 text-mb-green" />
                    )}
                    {activeOrder.order_type === "pickup"
                      ? "Kitchen Pickup"
                      : "Home Delivery"}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-mb-muted">
                    {activeOrder.order_type === "pickup"
                      ? "Pickup Location"
                      : "Delivery Address"}
                  </p>
                  <p className="font-medium text-mb-charcoal inline-flex items-start gap-1.5 mt-0.5">
                    <MapPin className="h-3.5 w-3.5 text-mb-leaf shrink-0 mt-0.5" />
                    <span>
                      {activeOrder.order_type === "pickup"
                        ? CHECKOUT_CONFIG.pickupLocation
                        : `${activeOrder.delivery_address ?? ""}${
                            activeOrder.landmark
                              ? ` (Landmark: ${activeOrder.landmark})`
                              : ""
                          }`}
                    </span>
                  </p>
                </div>
                {activeOrder.order_instructions && (
                  <div className="sm:col-span-2">
                    <p className="text-xs text-mb-muted">
                      Customer Instructions
                    </p>
                    <p className="font-medium text-mb-charcoal">
                      {activeOrder.order_instructions}
                    </p>
                  </div>
                )}
              </div>

              {/* UPI Payment Verification Panel */}
              {inspection?.payment && (
                <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-heading font-bold uppercase tracking-wider text-amber-900">
                      <QrCode className="h-4 w-4" />
                      Submitted UPI Payment Details
                    </div>
                    <span className="text-[11px] font-heading font-bold text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded-full">
                      {inspection.payment.verification_status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-amber-900/80">
                        UPI Transaction ID / UTR
                      </p>
                      <p className="font-mono font-bold text-base text-mb-forest">
                        {inspection.payment.utr_number}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-amber-900/80">
                        Amount Claimed
                      </p>
                      <p className="font-heading font-bold text-base text-mb-forest">
                        ₹{inspection.payment.amount}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-amber-900/80">
                        Payment Timestamp
                      </p>
                      <p className="text-xs font-medium text-mb-charcoal">
                        {new Date(
                          inspection.payment.payment_timestamp
                        ).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-amber-900/80">
                        Payment Screenshot
                      </p>
                      {inspection.screenshotSignedUrl ? (
                        <a
                          href={inspection.screenshotSignedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-mb-forest underline mt-0.5"
                        >
                          Open Payment Screenshot
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <p className="text-xs text-mb-muted">Not uploaded</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Ordered Items */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-heading font-bold uppercase tracking-wider text-mb-green">
                  <Package className="h-4 w-4" />
                  Order Items
                </div>
                <div className="rounded-2xl border border-mb-border divide-y divide-mb-border">
                  {activeItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 flex items-start justify-between gap-4 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-mb-charcoal">
                          {item.product_name}
                          {item.product_variant
                            ? ` (${item.product_variant})`
                            : ""}{" "}
                          <span className="text-mb-muted font-normal">
                            &times; {item.quantity}
                          </span>
                        </p>
                        {Array.isArray(item.customizations) &&
                          item.customizations.length > 0 && (
                            <p className="text-xs text-mb-muted mt-0.5">
                              {item.customizations
                                .map((c) => c.label)
                                .join(", ")}
                            </p>
                          )}
                        <p className="text-xs text-mb-muted mt-0.5">
                          Unit: ₹{item.unit_price}
                        </p>
                      </div>
                      <span className="font-heading font-bold text-mb-forest shrink-0">
                        ₹{item.item_total}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals */}
              <div className="rounded-2xl bg-mb-tint/70 border border-mb-border p-4 space-y-1.5 text-sm">
                <div className="flex justify-between text-mb-muted">
                  <span>Subtotal</span>
                  <span>₹{activeOrder.subtotal}</span>
                </div>
                <div className="flex justify-between text-mb-muted">
                  <span>Delivery Charge</span>
                  <span>
                    {activeOrder.delivery_charge === 0
                      ? "Free"
                      : `₹${activeOrder.delivery_charge}`}
                  </span>
                </div>
                <div className="flex justify-between font-heading font-bold text-base text-mb-forest pt-2 border-t border-mb-border">
                  <span>Total Amount</span>
                  <span>₹{activeOrder.total_amount}</span>
                </div>
              </div>
            </>
          )}

          {/* Post-decision next actions OR Explicit Confirmation Action (POST only) */}
          {decisionResult?.ok && activeOrder ? (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2 border-t border-mb-border">
              {activeOrder.order_status === "APPROVED" &&
                decisionResult.stageManageToken && (
                  <Link
                    href={`/orders/stage?orderId=${encodeURIComponent(
                      activeOrder.id
                    )}&token=${encodeURIComponent(
                      decisionResult.stageManageToken
                    )}`}
                  >
                    <Button variant="primary" size="md">
                      {decisionResult.nextStage?.label ??
                        "Update Fulfillment Status"}
                    </Button>
                  </Link>
                )}
              <Link href="/">
                <Button variant="outline" size="md">
                  Return to MuscleBuddy Home
                </Button>
              </Link>
            </div>
          ) : (
            inspection?.valid &&
            (activeOrder?.order_status === "PENDING" ||
              activeOrder?.order_status === "PAYMENT_REVIEW") && (
              <div className="space-y-4 pt-2 border-t border-mb-border">
                {isReject && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="rejection-reason"
                      className="block text-sm font-heading font-semibold text-mb-forest"
                    >
                      Rejection Reason (Optional)
                    </label>
                    <textarea
                      id="rejection-reason"
                      rows={3}
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="e.g., Item currently out of stock or outside delivery hours..."
                      className="w-full rounded-xl border border-mb-border bg-mb-white px-3.5 py-2.5 text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-red-400"
                    />
                  </div>
                )}

                {submitError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-800 font-medium">
                    {submitError}
                  </div>
                )}

                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={isSubmitting}
                  onClick={handleConfirmDecision}
                  className={
                    isReject
                      ? "!bg-red-700 hover:!bg-red-800 !border-red-700 text-white"
                      : ""
                  }
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : isApprove ? (
                    <>
                      <CheckCircle2 className="h-5 w-5" />
                      Confirm Payment &amp; Approve Order
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5" />
                      Confirm Rejection
                    </>
                  )}
                </Button>
              </div>
            )
          )}
        </Card>
      )}
    </div>
  );
}

export default function OrderDecisionPage() {
  return (
    <div className="min-h-screen flex flex-col bg-mb-cream">
      <Navbar />
      <main id="main-content" className="flex-1 py-10 md:py-14">
        <Suspense
          fallback={
            <div className="mb-container max-w-2xl">
              <Card padding="lg" className="text-center py-14">
                <Loader2 className="h-8 w-8 animate-spin text-mb-green mx-auto" />
              </Card>
            </div>
          }
        >
          <OrderDecisionContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
