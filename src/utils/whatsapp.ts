import { CHECKOUT_CONFIG } from "@/config/checkoutConfig";
import type { OrderRecord } from "@/types";

/**
 * Formats a structured WhatsApp order message matching MuscleBuddy's template.
 */
export function formatWhatsAppOrderMessage(order: OrderRecord): string {
  const { orderId, payload } = order;
  const { items, customer, subtotalInr, deliveryFeeInr, totalInr } = payload;

  const itemBlocks = items.map((item, idx) => {
    const lines = [`${idx + 1}. ${item.meal.name}`];
    if (item.selectedSize) {
      lines.push(`   Size: ${item.selectedSize.label}`);
    }
    if (item.selectedCustomizations && item.selectedCustomizations.length > 0) {
      lines.push(
        `   Customizations: ${item.selectedCustomizations
          .map((c) => c.label)
          .join(", ")}`
      );
    }
    lines.push(`   Quantity: ${item.quantity}`);
    lines.push(`   Price: ₹${item.unitPriceInr} each`);
    return lines.join("\n");
  });

  const customerLines = [
    `Name: ${customer.fullName}`,
    `Phone: ${customer.phone}`,
    `Order Type: ${
      customer.orderType === "pickup" ? "Kitchen Pickup" : "Home Delivery"
    }`,
    customer.orderType === "pickup"
      ? `Pickup Point: ${CHECKOUT_CONFIG.pickupLocation}`
      : `Address: ${customer.deliveryAddress ?? ""}`,
    customer.orderType === "delivery" && customer.landmark
      ? `Landmark: ${customer.landmark}`
      : null,
    customer.orderInstructions
      ? `Instructions: ${customer.orderInstructions}`
      : null,
  ].filter((line): line is string => line !== null);

  const messageLines = [
    "Hello MuscleBuddy!",
    "",
    `I would like to place an order. (Ref: ${orderId})`,
    "",
    "ORDER DETAILS:",
    "",
    itemBlocks.join("\n\n"),
    "",
    `Subtotal: ₹${subtotalInr}`,
    deliveryFeeInr > 0 ? `Delivery Charge: ₹${deliveryFeeInr}` : null,
    `Final Total: ₹${totalInr}`,
    "",
    "CUSTOMER DETAILS:",
    "",
    ...customerLines,
    "",
    "Please confirm my order.",
  ].filter((line): line is string => line !== null);

  return messageLines.join("\n");
}

/**
 * Builds an encoded https://wa.me URL for the official MuscleBuddy WhatsApp number.
 */
export function buildWhatsAppOrderUrl(order: OrderRecord): string | null {
  const digits = CHECKOUT_CONFIG.whatsappBusinessNumber.replace(/\D/g, "");
  if (digits.length < 10) {
    return null;
  }
  const message = formatWhatsAppOrderMessage(order);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
