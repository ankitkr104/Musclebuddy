"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  MessageCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CHECKOUT_CONFIG } from "@/config/checkoutConfig";
import type { OrderRecord } from "@/types";
import {
  buildWhatsAppOrderUrl,
  formatWhatsAppOrderMessage,
} from "@/utils/whatsapp";

interface OrderPlacedSummaryProps {
  order: OrderRecord;
}

export function OrderPlacedSummary({ order }: OrderPlacedSummaryProps) {
  const [copied, setCopied] = useState(false);

  const whatsappUrl = buildWhatsAppOrderUrl(order);
  const formattedMessage = formatWhatsAppOrderMessage(order);
  const { customer, items, subtotalInr, deliveryFeeInr, totalInr } =
    order.payload;

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(formattedMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  };

  return (
    <Card padding="lg" className="max-w-2xl mx-auto space-y-6">
      {/* Header: Pending Business Confirmation */}
      <div className="text-center pb-6 border-b border-mb-border">
        <div className="h-14 w-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center mx-auto mb-4">
          <Clock className="h-7 w-7" />
        </div>
        <Badge variant="neutral" className="mb-3 bg-amber-50 text-amber-900 border-amber-200">
          Pending Business Confirmation
        </Badge>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-mb-forest">
          Your Order Summary Is Ready, {customer.fullName}
        </h1>
        <p className="mt-2 text-sm text-mb-muted max-w-md mx-auto leading-relaxed">
          Your order summary is ready! Send the message on WhatsApp to complete
          your order. Our team will confirm your order shortly. (Ref:{" "}
          <span className="font-heading font-bold text-mb-forest">
            {order.orderId}
          </span>
          )
        </p>
      </div>

      {/* WhatsApp Action or Clear Setup Instruction */}
      {whatsappUrl ? (
        <div className="rounded-2xl bg-mb-tint border border-mb-leaf/45 p-5 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1"
            >
              <Button variant="primary" size="lg" fullWidth>
                <MessageCircle className="h-5 w-5 text-mb-leaf" />
                Send Order on WhatsApp
                <ExternalLink className="h-4 w-4 opacity-80" />
              </Button>
            </a>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={handleCopySummary}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-mb-green" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy Summary
                </>
              )}
            </Button>
          </div>
          <p className="text-xs text-mb-forest/85 text-center">
            Opening WhatsApp pre-fills your order details. Your order will be
            confirmed only after MuscleBuddy replies.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-950 space-y-1 leading-relaxed">
              <p className="font-heading font-bold text-sm">
                WhatsApp Business Number Not Configured
              </p>
              <p>
                Set{" "}
                <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono">
                  NEXT_PUBLIC_WHATSAPP_NUMBER
                </code>{" "}
                (e.g.{" "}
                <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono">
                  9198XXXXXXXX
                </code>
                ) in{" "}
                <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono">
                  .env.local
                </code>{" "}
                or update{" "}
                <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono">
                  whatsappBusinessNumber
                </code>{" "}
                in{" "}
                <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono">
                  src/config/checkoutConfig.ts
                </code>{" "}
                to enable one-click WhatsApp ordering.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopySummary}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-mb-green" />
                Order Summary Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Formatted Order Summary
              </>
            )}
          </Button>
        </div>
      )}

      {/* Structured Customer & Delivery Details */}
      <div className="space-y-3 text-sm border-b border-mb-border pb-5">
        <h2 className="font-heading text-base font-bold text-mb-forest">
          Customer &amp; Order Details
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-mb-muted">Customer Name</p>
            <p className="font-semibold text-mb-charcoal">{customer.fullName}</p>
          </div>
          <div>
            <p className="text-xs text-mb-muted">Mobile Number</p>
            <p className="font-semibold text-mb-charcoal">{customer.phone}</p>
          </div>
          <div>
            <p className="text-xs text-mb-muted">Preference</p>
            <p className="font-semibold text-mb-forest">
              {customer.orderType === "pickup"
                ? "Kitchen Pickup"
                : "Home Delivery"}
            </p>
          </div>
          <div>
            <p className="text-xs text-mb-muted">
              {customer.orderType === "pickup"
                ? "Pickup Location"
                : "Delivery Address"}
            </p>
            <p className="font-medium text-mb-charcoal">
              {customer.orderType === "pickup"
                ? CHECKOUT_CONFIG.pickupLocation
                : customer.deliveryAddress}
            </p>
            {customer.landmark && customer.orderType === "delivery" && (
              <p className="text-xs text-mb-muted mt-0.5">
                Landmark: {customer.landmark}
              </p>
            )}
          </div>
        </div>
        {customer.orderInstructions && (
          <div className="rounded-xl bg-mb-cream p-3 border border-mb-border text-xs text-mb-charcoal">
            <span className="font-semibold text-mb-forest">Instructions:</span>{" "}
            {customer.orderInstructions}
          </div>
        )}
      </div>

      {/* Ordered Products, Customizations & Totals */}
      <div className="space-y-3 border-b border-mb-border pb-5">
        <h2 className="font-heading text-base font-bold text-mb-forest">
          Ordered Items
        </h2>
        <div className="space-y-2.5">
          {items.map((item) => (
            <div
              key={item.cartItemId}
              className="flex items-start justify-between gap-4 text-sm"
            >
              <div>
                <p className="font-medium text-mb-charcoal">
                  {item.meal.name}
                  {item.selectedSize ? ` (${item.selectedSize.label})` : ""}{" "}
                  <span className="text-mb-muted">× {item.quantity}</span>
                </p>
                {item.selectedCustomizations &&
                  item.selectedCustomizations.length > 0 && (
                    <p className="text-xs text-mb-muted">
                      {item.selectedCustomizations
                        .map((c) => c.label)
                        .join(", ")}
                    </p>
                  )}
              </div>
              <span className="font-heading font-semibold text-mb-forest shrink-0">
                ₹{item.unitPriceInr * item.quantity}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-mb-border space-y-1.5 text-sm">
          <div className="flex justify-between text-mb-muted">
            <span>Subtotal</span>
            <span className="text-mb-charcoal font-medium">₹{subtotalInr}</span>
          </div>
          <div className="flex justify-between text-mb-muted">
            <span>
              {customer.orderType === "pickup"
                ? "Pickup Charge"
                : "Delivery Charge"}
            </span>
            <span className="text-mb-charcoal font-medium">
              {deliveryFeeInr === 0 ? "Free" : `₹${deliveryFeeInr}`}
            </span>
          </div>
          <div className="pt-2 border-t border-mb-border flex justify-between items-baseline">
            <span className="font-heading font-bold text-mb-forest">
              Final Amount
            </span>
            <span className="mb-price text-xl">₹{totalInr}</span>
          </div>
        </div>
      </div>

      {/* Footer Action */}
      <div className="flex justify-center">
        <Link href="/#menu">
          <Button variant="outline" size="md">
            Back to Menu
          </Button>
        </Link>
      </div>
    </Card>
  );
}
