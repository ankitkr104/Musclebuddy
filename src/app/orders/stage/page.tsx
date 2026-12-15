"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CHECKOUT_CONFIG } from "@/config/checkoutConfig";
import type { DatabaseOrder, DatabaseOrderItem, OrderStatus } from "@/types";

interface StageInfo {
  status: string;
  label: string;
}

interface StageInspectResponse {
  valid: boolean;
  code: number;
  message: string;
  order?: DatabaseOrder;
  items?: DatabaseOrderItem[];
  nextStage?: StageInfo | null;
}

interface StageAdvanceResponse {
  ok: boolean;
  message: string;
  order?: DatabaseOrder;
  items?: DatabaseOrderItem[];
  nextStage?: StageInfo | null;
}

const STAGE_STEPS_DELIVERY: { status: OrderStatus; label: string }[] = [
  { status: "APPROVED", label: "Approved" },
  { status: "PREPARING", label: "Preparing" },
  { status: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
  { status: "DELIVERED", label: "Delivered" },
];

const STAGE_STEPS_PICKUP: { status: OrderStatus; label: string }[] = [
  { status: "APPROVED", label: "Approved" },
  { status: "PREPARING", label: "Preparing" },
  { status: "READY_FOR_PICKUP", label: "Ready for Pickup" },
  { status: "DELIVERED", label: "Delivered" },
];

function OrderStageContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId")?.trim() ?? "";
  const token = searchParams.get("token")?.trim() ?? "";

  const [isLoading, setIsLoading] = useState(true);
  const [order, setOrder] = useState<DatabaseOrder | null>(null);
  const [items, setItems] = useState<DatabaseOrderItem[]>([]);
  const [nextStage, setNextStage] = useState<StageInfo | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      if (!orderId || !token) {
        if (active) {
          setErrorMessage("Invalid or incomplete order stage link.");
          setIsLoading(false);
        }
        return;
      }

      try {
        const res = await fetch(
          `/api/orders/stage?orderId=${encodeURIComponent(
            orderId
          )}&token=${encodeURIComponent(token)}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as StageInspectResponse;
        if (!active) return;

        if (!res.ok || !data.valid || !data.order) {
          setErrorMessage(data.message || "Unable to load order.");
        } else {
          setOrder(data.order);
          setItems(data.items ?? []);
          setNextStage(data.nextStage ?? null);
        }
      } catch (err) {
        if (active) {
          setErrorMessage(
            err instanceof Error ? err.message : "Failed to load order."
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [orderId, token]);

  const handleAdvance = async () => {
    if (!order || !nextStage) return;
    setIsUpdating(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/orders/stage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          token,
          targetStatus: nextStage.status,
        }),
      });
      const data = (await res.json()) as StageAdvanceResponse;
      if (!res.ok || !data.ok || !data.order) {
        setErrorMessage(data.message || "Could not update order status.");
        if (data.order) setOrder(data.order);
        if (data.nextStage !== undefined) setNextStage(data.nextStage);
        return;
      }
      setOrder(data.order);
      setItems(data.items ?? items);
      setNextStage(data.nextStage ?? null);
      setStatusMessage(data.message);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Network error updating order."
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const steps =
    order?.order_type === "pickup" ? STAGE_STEPS_PICKUP : STAGE_STEPS_DELIVERY;
  const activeStepIdx = order
    ? steps.findIndex((s) => s.status === order.order_status)
    : -1;

  return (
    <div className="mb-container max-w-2xl">
      {isLoading ? (
        <Card padding="lg" className="text-center py-14 space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-mb-green mx-auto" />
          <p className="text-sm text-mb-muted">
            Loading MuscleBuddy fulfillment controls...
          </p>
        </Card>
      ) : !order ? (
        <Card padding="lg" className="text-center space-y-4">
          <AlertTriangle className="h-10 w-10 text-amber-600 mx-auto" />
          <h1 className="font-heading text-2xl font-bold text-mb-forest">
            Link Unavailable
          </h1>
          <p className="text-sm text-mb-muted">
            {errorMessage || "This fulfillment link is invalid or expired."}
          </p>
          <Link href="/">
            <Button variant="outline" size="md">
              Return Home
            </Button>
          </Link>
        </Card>
      ) : (
        <Card padding="lg" className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-mb-border">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-heading font-bold uppercase tracking-wider text-mb-green mb-1">
                <ShieldCheck className="h-4 w-4" />
                MuscleBuddy Fulfillment
              </div>
              <h1 className="font-heading text-2xl font-bold text-mb-forest">
                Order {order.order_number}
              </h1>
              <p className="text-xs text-mb-muted mt-1">
                Placed on{" "}
                {new Date(order.created_at).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            </div>

            <Badge variant="leaf" className="py-1.5 px-3">
              <Clock className="h-3.5 w-3.5" />
              {order.order_status.replaceAll("_", " ")}
            </Badge>
          </div>

          {/* Customer Contact Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-mb-cream/70 border border-mb-border rounded-2xl p-4">
            <div>
              <p className="text-xs text-mb-muted">Customer Name</p>
              <p className="font-semibold text-mb-charcoal">
                {order.customer_name}
              </p>
            </div>
            <div>
              <p className="text-xs text-mb-muted">Phone Number</p>
              <a
                href={`tel:${order.customer_phone}`}
                className="font-semibold text-mb-forest underline inline-flex items-center gap-1.5"
              >
                <Phone className="h-3.5 w-3.5 text-mb-green" />
                {order.customer_phone}
              </a>
            </div>
            <div>
              <p className="text-xs text-mb-muted">Customer Email</p>
              {order.customer_email ? (
                <a
                  href={`mailto:${order.customer_email}`}
                  className="font-medium text-mb-forest underline inline-flex items-center gap-1.5 break-all"
                >
                  <Mail className="h-3.5 w-3.5 text-mb-green shrink-0" />
                  {order.customer_email}
                </a>
              ) : (
                <p className="text-mb-muted">Not provided</p>
              )}
            </div>
            <div>
              <p className="text-xs text-mb-muted">
                {order.order_type === "pickup"
                  ? "Pickup Location"
                  : "Delivery Address"}
              </p>
              <p className="font-medium text-mb-charcoal inline-flex items-start gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-mb-leaf shrink-0 mt-0.5" />
                <span>
                  {order.order_type === "pickup"
                    ? CHECKOUT_CONFIG.pickupLocation
                    : `${order.delivery_address ?? ""}${
                        order.landmark ? ` (${order.landmark})` : ""
                      }`}
                </span>
              </p>
            </div>
            {order.order_instructions && (
              <div className="sm:col-span-2">
                <p className="text-xs text-mb-muted">Customer Instructions</p>
                <p className="font-medium text-mb-charcoal">
                  {order.order_instructions}
                </p>
              </div>
            )}
          </div>

          {/* Fulfillment Stepper */}
          <div className="grid grid-cols-4 gap-2">
            {steps.map((step, idx) => {
              const reached = activeStepIdx >= idx;
              return (
                <div key={step.status} className="space-y-1.5">
                  <div
                    className={`h-2 rounded-full ${
                      reached ? "bg-mb-green" : "bg-mb-border"
                    }`}
                  />
                  <p
                    className={`text-[11px] font-heading font-semibold ${
                      reached ? "text-mb-forest" : "text-mb-muted"
                    }`}
                  >
                    {step.label}
                  </p>
                </div>
              );
            })}
          </div>

          {statusMessage && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-900 font-medium flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>{statusMessage} (Customer My Orders updated live.)</span>
            </div>
          )}

          {errorMessage && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-800 font-medium">
              {errorMessage}
            </div>
          )}

          {/* Items Snapshot */}
          {items.length > 0 && (
            <div className="rounded-2xl bg-mb-cream/70 border border-mb-border p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-heading font-bold uppercase tracking-wider text-mb-green mb-1">
                <Package className="h-3.5 w-3.5" />
                Items ({items.length})
              </div>
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between text-sm text-mb-charcoal"
                >
                  <span>
                    {item.product_name}
                    {item.product_variant ? ` (${item.product_variant})` : ""}{" "}
                    &times; {item.quantity}
                  </span>
                  <span className="font-semibold">₹{item.item_total}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-mb-border flex justify-between font-heading font-bold text-mb-forest">
                <span>Total</span>
                <span>₹{order.total_amount}</span>
              </div>
            </div>
          )}

          {/* Next Action Button */}
          {nextStage ? (
            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              disabled={isUpdating}
              onClick={handleAdvance}
            >
              {isUpdating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Updating status...
                </>
              ) : (
                <>
                  <Truck className="h-5 w-5" />
                  {nextStage.label}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          ) : (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-center space-y-1">
              <CheckCircle2 className="h-6 w-6 text-emerald-700 mx-auto" />
              <p className="font-heading text-sm font-bold text-emerald-950">
                Order {order.order_number} is {order.order_status.replaceAll("_", " ")}!
              </p>
              <p className="text-xs text-emerald-900">
                No further fulfillment steps remaining.
              </p>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

export default function OrderStagePage() {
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
          <OrderStageContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
