"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  MapPin,
  Package,
  Radio,
  ShoppingBag,
  Store,
  Truck,
  UserPlus,
  XCircle,
} from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { BUSINESS_CONFIG } from "@/config/businessConfig";
import { CHECKOUT_CONFIG } from "@/config/checkoutConfig";
import { useAuth } from "@/context/AuthContext";
import { getSupabaseClient } from "@/lib/supabaseClient";
import type {
  DatabaseOrder,
  DatabasePayment,
  OrderStatus,
  PaymentVerificationStatus,
} from "@/types";

const STATUS_BADGE_MAP: Record<
  OrderStatus,
  { label: string; classes: string }
> = {
  PENDING_PAYMENT: {
    label: "Pending Payment",
    classes: "bg-amber-50 text-amber-900 border-amber-300",
  },
  PAYMENT_REVIEW: {
    label: "Payment Review",
    classes: "bg-orange-50 text-orange-900 border-orange-300",
  },
  PENDING: {
    label: "Pending",
    classes: "bg-orange-50 text-orange-900 border-orange-300",
  },
  APPROVED: {
    label: "Approved",
    classes: "bg-emerald-50 text-emerald-900 border-emerald-300",
  },
  REJECTED: {
    label: "Rejected",
    classes: "bg-red-50 text-red-900 border-red-300",
  },
  PREPARING: {
    label: "Preparing",
    classes: "bg-blue-50 text-blue-900 border-blue-300",
  },
  READY: {
    label: "Ready",
    classes: "bg-blue-50 text-blue-900 border-blue-300",
  },
  READY_FOR_PICKUP: {
    label: "Ready for Pickup",
    classes: "bg-blue-50 text-blue-900 border-blue-300",
  },
  OUT_FOR_DELIVERY: {
    label: "Out for Delivery",
    classes: "bg-blue-50 text-blue-900 border-blue-300",
  },
  COMPLETED: {
    label: "Completed",
    classes: "bg-emerald-50 text-emerald-900 border-emerald-300",
  },
  DELIVERED: {
    label: "Delivered",
    classes: "bg-emerald-50 text-emerald-900 border-emerald-300",
  },
  CANCELLED: {
    label: "Cancelled",
    classes: "bg-red-50 text-red-900 border-red-300",
  },
};

const PAYMENT_STATUS_BADGE_MAP: Record<
  PaymentVerificationStatus,
  { label: string; classes: string }
> = {
  NOT_SUBMITTED: {
    label: "Not Submitted",
    classes: "bg-amber-50 text-amber-900 border-amber-300",
  },
  SUBMITTED: {
    label: "Under Verification",
    classes: "bg-orange-50 text-orange-900 border-orange-300",
  },
  VERIFIED: {
    label: "Verified",
    classes: "bg-emerald-50 text-emerald-900 border-emerald-300",
  },
  REJECTED: {
    label: "Rejected",
    classes: "bg-red-50 text-red-900 border-red-300",
  },
};

function getOrderTimelineLabels(order: DatabaseOrder): string[] {
  const finalStepLabel =
    order.order_status === "DELIVERED" || order.order_status === "COMPLETED"
      ? "Delivered"
      : order.order_type === "pickup"
      ? "Ready for Pickup"
      : "Out for Delivery";

  return [
    "Order placed",
    "Payment Review",
    order.order_status === "REJECTED" ? "Rejected" : "Approved",
    "Preparing",
    finalStepLabel,
  ];
}

function getOrderTimelineStepIndex(order: DatabaseOrder): number {
  const paymentStatus = order.payment_status ?? "NOT_SUBMITTED";
  if (
    order.order_status === "OUT_FOR_DELIVERY" ||
    order.order_status === "READY_FOR_PICKUP" ||
    order.order_status === "READY" ||
    order.order_status === "DELIVERED" ||
    order.order_status === "COMPLETED"
  ) {
    return 4;
  }
  if (order.order_status === "PREPARING") {
    return 3;
  }
  if (order.order_status === "APPROVED" || order.order_status === "REJECTED") {
    return 2;
  }
  if (
    paymentStatus === "SUBMITTED" ||
    order.order_status === "PAYMENT_REVIEW" ||
    order.order_status === "PENDING"
  ) {
    return 1;
  }
  return 0;
}

function getLatestPayment(order: DatabaseOrder): DatabasePayment | null {
  if (!order.payments || order.payments.length === 0) return null;
  return [...order.payments].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )[0];
}

export default function MyOrdersPage() {
  const { authUser, isLoading: isAuthLoading, openAuthModal } = useAuth();
  const [orders, setOrders] = useState<DatabaseOrder[]>([]);
  const [isFetching, setIsFetching] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [realtimeLive, setRealtimeLive] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || !authUser) {
      return;
    }

    let isMounted = true;

    async function loadOrders() {
      if (!supabase || !authUser) return;
      setIsFetching(true);
      setFetchError(null);
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*), payments(*)")
        .eq("user_id", authUser.id)
        .order("created_at", { ascending: false });

      if (!isMounted) return;
      if (error) {
        setFetchError(error.message);
      } else {
        setOrders((data ?? []) as DatabaseOrder[]);
      }
      setIsFetching(false);
    }

    loadOrders();

    // Supabase Realtime subscription for live WhatsApp approval/rejection updates
    const channel = supabase
      .channel(`orders-user-${authUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `user_id=eq.${authUser.id}`,
        },
        (payload) => {
          if (payload.eventType === "UPDATE") {
            const updated = payload.new as DatabaseOrder;
            setOrders((prev) =>
              prev.map((o) =>
                o.id === updated.id
                  ? {
                      ...updated,
                      order_items: o.order_items,
                      payments: o.payments,
                    }
                  : o
              )
            );
          } else if (payload.eventType === "INSERT") {
            loadOrders();
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "payments",
          filter: `user_id=eq.${authUser.id}`,
        },
        () => {
          loadOrders();
        }
      )
      .subscribe((status) => {
        if (isMounted) {
          setRealtimeLive(status === "SUBSCRIBED");
        }
      });

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, [authUser]);

  return (
    <div className="min-h-screen flex flex-col bg-mb-cream">
      <Navbar />

      <main id="main-content" className="flex-1 py-10 md:py-14">
        <div className="mb-container max-w-4xl">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <Link
                href="/#menu"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-mb-green hover:text-mb-forest mb-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Menu
              </Link>
              <h1 className="font-heading text-3xl font-bold text-mb-forest">
                My Orders
              </h1>
            </div>

            {authUser && realtimeLive && (
              <Badge variant="leaf" className="py-1.5 px-3">
                <Radio className="h-3.5 w-3.5 text-mb-green animate-pulse" />
                Live Status Updates Active
              </Badge>
            )}
          </div>

          {isAuthLoading ? (
            <Card padding="lg" className="text-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-mb-green mx-auto mb-2" />
              <p className="text-sm text-mb-muted">Checking your session...</p>
            </Card>
          ) : !authUser ? (
            <Card padding="lg" className="max-w-lg mx-auto text-center space-y-5">
              <div className="h-14 w-14 rounded-2xl bg-mb-tint text-mb-forest flex items-center justify-center mx-auto">
                <Lock className="h-7 w-7 text-mb-green" />
              </div>
              <div>
                <h2 className="font-heading text-2xl font-bold text-mb-forest">
                  Login to View Your Orders
                </h2>
                <p className="mt-2 text-sm text-mb-muted leading-relaxed">
                  Log in to view your current and past MuscleBuddy orders and
                  see live approval updates.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={() => openAuthModal("signin")}
                >
                  Login
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  fullWidth
                  onClick={() => openAuthModal("signup")}
                >
                  <UserPlus className="h-4 w-4" />
                  Create Account
                </Button>
              </div>
            </Card>
          ) : isFetching ? (
            <Card padding="lg" className="text-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-mb-green mx-auto mb-2" />
              <p className="text-sm text-mb-muted">Loading your orders...</p>
            </Card>
          ) : fetchError ? (
            <Card padding="lg" className="text-center space-y-3">
              <p className="text-sm text-red-700 font-medium">{fetchError}</p>
              <p className="text-xs text-mb-muted">
                Ensure <code className="font-mono">supabase/orders_schema.sql</code>{" "}
                has been executed in your Supabase SQL Editor.
              </p>
            </Card>
          ) : orders.length === 0 ? (
            <Card padding="lg" className="max-w-lg mx-auto text-center space-y-4">
              <div className="h-14 w-14 rounded-2xl bg-mb-tint text-mb-forest flex items-center justify-center mx-auto">
                <ShoppingBag className="h-7 w-7 text-mb-green" />
              </div>
              <h2 className="font-heading text-xl font-bold text-mb-forest">
                No orders yet
              </h2>
              <p className="text-sm text-mb-muted">
                Once you place an order, you can track its live approval status
                here.
              </p>
              <Link href="/#menu" className="inline-block pt-1">
                <Button variant="primary" size="md">
                  Explore Menu
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </Card>
          ) : (
            <div className="space-y-6">
              {orders.map((order) => {
                const badge =
                  STATUS_BADGE_MAP[order.order_status] ??
                  STATUS_BADGE_MAP.PENDING;
                const payStatus = order.payment_status ?? "NOT_SUBMITTED";
                const payBadge = PAYMENT_STATUS_BADGE_MAP[payStatus];
                const stepIdx = getOrderTimelineStepIndex(order);
                const timelineLabels = getOrderTimelineLabels(order);
                const latestPayment = getLatestPayment(order);

                return (
                  <Card key={order.id} padding="lg" className="space-y-5">
                    {/* Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-mb-border pb-4">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <Package className="h-4 w-4 text-mb-green" />
                          <span className="font-heading text-lg font-bold text-mb-forest">
                            {order.order_number}
                          </span>
                        </div>
                        <p className="text-xs text-mb-muted mt-1">
                          Placed on{" "}
                          {new Date(order.created_at).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-heading font-bold border ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                        <span className="mb-price text-xl">
                          ₹{order.total_amount}
                        </span>
                      </div>
                    </div>

                    {/* Prominent Status Banner */}
                    {order.order_status === "PENDING_PAYMENT" && (
                      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <Clock className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-heading text-sm font-bold text-amber-950">
                              Awaiting UPI Payment Submission
                            </p>
                            <p className="text-xs text-amber-900 mt-0.5">
                              Scan the MuscleBuddy QR code and submit your UTR
                              number to start verification.
                            </p>
                          </div>
                        </div>
                        <Link href={`/checkout?payOrderId=${order.id}`}>
                          <Button variant="primary" size="sm">
                            Pay via UPI QR
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      </div>
                    )}

                    {(order.order_status === "PAYMENT_REVIEW" ||
                      order.order_status === "PENDING") && (
                      <div className="rounded-2xl bg-orange-50 border border-orange-200 p-4 flex items-start gap-3">
                        <Clock className="h-5 w-5 text-orange-700 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-heading text-sm font-bold text-orange-950">
                            Payment details submitted successfully. Your payment
                            is waiting for verification.
                          </p>
                          <p className="text-xs text-orange-900 mt-0.5">
                            This page updates automatically as soon as
                            MuscleBuddy verifies your payment.
                          </p>
                        </div>
                      </div>
                    )}

                    {order.order_status === "APPROVED" && (
                      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
                        <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-heading text-sm font-bold text-emerald-950">
                            Payment verified! Your MuscleBuddy order has been
                            approved.
                          </p>
                          <p className="text-xs text-emerald-900 mt-0.5">
                            Thank you for choosing MuscleBuddy.
                          </p>
                        </div>
                      </div>
                    )}

                    {order.order_status === "REJECTED" && (
                      <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <XCircle className="h-5 w-5 text-red-700 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-heading text-sm font-bold text-red-950">
                              Payment could not be verified. Please contact
                              MuscleBuddy or submit the correct payment details.
                            </p>
                            {order.rejection_reason && (
                              <p className="text-xs text-red-900 mt-0.5">
                                Reason: {order.rejection_reason}
                              </p>
                            )}
                          </div>
                        </div>
                        <Link href={`/checkout?payOrderId=${order.id}`}>
                          <Button variant="outline" size="sm">
                            Resubmit Payment
                          </Button>
                        </Link>
                      </div>
                    )}

                    {order.order_status === "PREPARING" && (
                      <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4 flex items-start gap-3">
                        <Package className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-heading text-sm font-bold text-blue-950">
                            Your food is being prepared.
                          </p>
                        </div>
                      </div>
                    )}

                    {order.order_status === "READY_FOR_PICKUP" && (
                      <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4 flex items-start gap-3">
                        <Store className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-heading text-sm font-bold text-blue-950">
                            Your order is ready for pickup!
                          </p>
                        </div>
                      </div>
                    )}

                    {order.order_status === "OUT_FOR_DELIVERY" && (
                      <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4 flex items-start gap-3">
                        <Truck className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-heading text-sm font-bold text-blue-950">
                            Your order is on its way!
                          </p>
                        </div>
                      </div>
                    )}

                    {order.order_status === "DELIVERED" && (
                      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-heading text-sm font-bold text-emerald-950">
                              Your order has been delivered. Enjoy your meal!
                            </p>
                          </div>
                        </div>
                        <a
                          href={BUSINESS_CONFIG.reviewFormUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button variant="outline" size="sm">
                            Leave a Review
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        </a>
                      </div>
                    )}

                    {/* 5-Step Order Progress Timeline */}
                    <div className="grid grid-cols-5 gap-1.5 sm:gap-2 pt-1">
                      {timelineLabels.map((label, i) => {
                        const isRejectedStep =
                          order.order_status === "REJECTED" && i === 2;
                        const reached =
                          order.order_status === "REJECTED"
                            ? i <= 2
                            : i <= stepIdx;
                        return (
                          <div key={label} className="space-y-1.5">
                            <div
                              className={`h-1.5 rounded-full ${
                                isRejectedStep
                                  ? "bg-red-600"
                                  : reached
                                  ? "bg-mb-green"
                                  : "bg-mb-border"
                              }`}
                            />
                            <p
                              className={`text-[10px] sm:text-[11px] font-heading font-semibold leading-tight text-center sm:text-left ${
                                isRejectedStep
                                  ? "text-red-700"
                                  : reached
                                  ? "text-mb-forest"
                                  : "text-mb-muted"
                              }`}
                            >
                              {label}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    {/* Payment Summary Row */}
                    <div className="pt-4 border-t border-mb-border grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                      <div className="space-y-0.5">
                        <p className="text-mb-muted font-medium">
                          Payment Method
                        </p>
                        <p className="font-heading font-bold text-mb-forest">
                          UPI QR
                        </p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-mb-muted font-medium">
                          UPI Transaction ID / UTR
                        </p>
                        <p className="font-mono font-bold text-mb-charcoal break-all">
                          {latestPayment?.utr_number ?? "Not submitted yet"}
                        </p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-mb-muted font-medium">
                          Payment Status
                        </p>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-heading font-bold border ${payBadge.classes}`}
                        >
                          {payBadge.label}
                        </span>
                      </div>
                    </div>

                    {/* Ordered Products */}
                    {order.order_items && order.order_items.length > 0 && (
                      <div className="pt-4 border-t border-mb-border space-y-2.5">
                        {order.order_items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-start justify-between gap-4 text-sm"
                          >
                            <div>
                              <p className="font-medium text-mb-charcoal">
                                {item.product_name}
                                {item.product_variant
                                  ? ` (${item.product_variant})`
                                  : ""}{" "}
                                <span className="text-mb-muted">
                                  × {item.quantity}
                                </span>
                              </p>
                              {Array.isArray(item.customizations) &&
                                item.customizations.length > 0 && (
                                  <p className="text-xs text-mb-muted">
                                    {item.customizations
                                      .map((c) => c.label)
                                      .join(", ")}
                                  </p>
                                )}
                            </div>
                            <span className="font-heading font-semibold text-mb-forest shrink-0">
                              ₹{item.item_total}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Delivery Details */}
                    <div className="pt-4 border-t border-mb-border flex flex-wrap items-center gap-4 text-xs text-mb-muted">
                      <span className="inline-flex items-center gap-1.5 font-medium text-mb-charcoal">
                        {order.order_type === "pickup" ? (
                          <Store className="h-3.5 w-3.5 text-mb-green" />
                        ) : (
                          <Truck className="h-3.5 w-3.5 text-mb-green" />
                        )}
                        {order.order_type === "pickup"
                          ? "Kitchen Pickup"
                          : "Home Delivery"}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-mb-leaf" />
                        {order.order_type === "pickup"
                          ? CHECKOUT_CONFIG.pickupLocation
                          : `${order.delivery_address ?? ""}${
                              order.landmark ? ` (${order.landmark})` : ""
                            }`}
                      </span>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
