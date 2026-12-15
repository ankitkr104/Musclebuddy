import { CHECKOUT_CONFIG } from "@/config/checkoutConfig";
import type { OrderPayload, OrderRecord } from "@/types";

/**
 * Payment gateway adapter interface for future Razorpay / UPI integration.
 */
export interface PaymentGatewayAdapter {
  provider: "razorpay" | "cash_or_upi_at_counter";
  createPaymentIntent?: (
    amountInr: number,
    orderId: string
  ) => Promise<{
    gatewayOrderId: string;
  }>;
}

/**
 * Order repository interface for future database integration (e.g. Postgres / Supabase / Prisma).
 */
export interface OrderRepository {
  saveOrder: (order: OrderRecord) => Promise<OrderRecord>;
}

/**
 * Creates a structured order record with `pending_confirmation` status.
 * Opening WhatsApp does NOT confirm an order; the business must confirm it.
 * Swap the persistence step to POST `/api/orders` when connecting a database.
 */
export async function submitOrder(
  payload: OrderPayload
): Promise<OrderRecord> {
  if (!payload.items.length) {
    throw new Error("Cannot place an order with an empty cart.");
  }

  if (payload.subtotalInr < CHECKOUT_CONFIG.minimumOrderInr) {
    throw new Error(
      `Minimum order amount is ₹${CHECKOUT_CONFIG.minimumOrderInr}.`
    );
  }

  const orderNumber = Math.floor(100000 + Math.random() * 900000);
  const estimatedMins =
    payload.customer.orderType === "pickup"
      ? CHECKOUT_CONFIG.estimatedPickupMins
      : CHECKOUT_CONFIG.estimatedDeliveryMins;

  return {
    orderId: `MB-${orderNumber}`,
    placedAt: new Date().toISOString(),
    estimatedMins,
    status: "PENDING",
    paymentStatus: "pending_collection",
    payload,
  };
}
