import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Checkout",
  description:
    "Review your MuscleBuddy order, choose Pickup or Home Delivery near IIT Patna Main Gate 1, and send your order request via WhatsApp.",
};

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
