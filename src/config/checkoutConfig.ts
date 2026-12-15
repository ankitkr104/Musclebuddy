import { BUSINESS_CONFIG } from "@/config/businessConfig";

export const CHECKOUT_CONFIG = {
  /** Minimum cart subtotal (in INR) required to place an order */
  minimumOrderInr: 99,
  /** Standard delivery charge (in INR) for Home Delivery orders */
  deliveryFeeInr: 20,
  /** Optional free delivery threshold (set to null to always apply deliveryFeeInr) */
  freeDeliveryAboveInr: 299 as number | null,
  /** Pickup kitchen address */
  pickupLocation: BUSINESS_CONFIG.address,
  /** Estimated prep/delivery window */
  estimatedPickupMins: 15,
  estimatedDeliveryMins: 30,
  /** Official MuscleBuddy WhatsApp business number */
  whatsappBusinessNumber: BUSINESS_CONFIG.whatsappDigits,
  /** Business UPI QR configuration */
  upiId: process.env.NEXT_PUBLIC_UPI_ID || "Q498756123@ybl",
  upiPayeeName: "MuscleBuddy",
  upiQrImageUrl:
    process.env.NEXT_PUBLIC_UPI_QR_IMAGE_URL || "/images/musclebuddy-upi-qr.jpg",
  maxScreenshotBytes: 3 * 1024 * 1024,
  /** Daily ordering window in Asia/Kolkata (IST): 8:00 AM to 10:00 PM */
  orderingStartHourIst: 8,
  orderingEndHourIst: 22,
} as const;

export function getOrderingAvailability(now: Date = new Date()): {
  isOpen: boolean;
  hoursLabel: string;
  message: string;
} {
  const hourStr = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    hour12: false,
  }).format(now);
  const currentHour = Number(hourStr) % 24;
  const isOpen =
    currentHour >= CHECKOUT_CONFIG.orderingStartHourIst &&
    currentHour < CHECKOUT_CONFIG.orderingEndHourIst;

  return {
    isOpen,
    hoursLabel: "8:00 AM – 10:00 PM (Daily)",
    message: isOpen
      ? "Ordering is open (8:00 AM – 10:00 PM)."
      : "Orders are accepted daily from 8:00 AM to 10:00 PM (IST). Please place your order during ordering hours.",
  };
}

export function calculateDeliveryFee(
  subtotalInr: number,
  orderType: "pickup" | "delivery"
): number {
  if (orderType === "pickup" || subtotalInr <= 0) {
    return 0;
  }
  if (
    CHECKOUT_CONFIG.freeDeliveryAboveInr !== null &&
    subtotalInr >= CHECKOUT_CONFIG.freeDeliveryAboveInr
  ) {
    return 0;
  }
  return CHECKOUT_CONFIG.deliveryFeeInr;
}
