"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  UserPlus,
} from "lucide-react";
import { UpiPaymentSection } from "@/components/checkout/UpiPaymentSection";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  CHECKOUT_CONFIG,
  getOrderingAvailability,
} from "@/config/checkoutConfig";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { getSupabaseClient } from "@/lib/supabaseClient";
import type { DatabaseOrder } from "@/types";

export default function CheckoutPage() {
  const router = useRouter();
  const { authUser, profile, savedDelivery, isLoading, openAuthModal } =
    useAuth();
  const {
    items,
    isHydrated,
    orderType,
    setOrderType,
    subtotalInr,
    deliveryFeeInr,
    totalInr,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [fullName, setFullName] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [deliveryAddress, setDeliveryAddress] = useState<string | null>(null);
  const [landmark, setLandmark] = useState<string | null>(null);
  const [orderInstructions, setOrderInstructions] = useState("");
  const [isReviewStep, setIsReviewStep] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedOrderNumber, setSubmittedOrderNumber] = useState<
    string | null
  >(null);
  const [submittedOrderId, setSubmittedOrderId] = useState<string | null>(null);
  const [pendingPaymentOrder, setPendingPaymentOrder] =
    useState<DatabaseOrder | null>(null);
  const [emailNotifyFailed, setEmailNotifyFailed] = useState<string | null>(
    null
  );
  const [isRetryingNotify, setIsRetryingNotify] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !authUser) return;
    const payOrderId = new URLSearchParams(window.location.search).get(
      "payOrderId"
    );
    if (!payOrderId) return;

    const supabase = getSupabaseClient();
    if (!supabase) return;

    supabase
      .from("orders")
      .select("*")
      .eq("id", payOrderId)
      .eq("user_id", authUser.id)
      .maybeSingle()
      .then(({ data }) => {
        if (
          data &&
          (data.payment_status === "NOT_SUBMITTED" ||
            data.payment_status === "REJECTED")
        ) {
          setPendingPaymentOrder(data as DatabaseOrder);
        }
      });
  }, [authUser]);

  const effectiveFullName = fullName ?? "";
  const effectivePhone = phone ?? "";
  const effectiveAddress = deliveryAddress ?? "";
  const effectiveLandmark = landmark ?? "";

  const [liveScheduleAvailability, setLiveScheduleAvailability] = useState<{
    isOpen: boolean;
    hoursLabel: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/ordering-schedule", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            availability?: {
              isOpen: boolean;
              hoursLabel: string;
              message: string;
            };
          } | null
        ) => {
          if (active && data?.availability) {
            setLiveScheduleAvailability(data.availability);
          }
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const belowMinimum = subtotalInr < CHECKOUT_CONFIG.minimumOrderInr;
  const orderingAvailability = useMemo(
    () =>
      liveScheduleAvailability ??
      (isHydrated
        ? getOrderingAvailability()
        : {
            isOpen: true,
            hoursLabel: "8:00 AM – 10:00 PM (Daily)",
            message: "",
          }),
    [isHydrated, liveScheduleAvailability]
  );

  const amountNeeded = Math.max(
    0,
    CHECKOUT_CONFIG.minimumOrderInr - subtotalInr
  );

  const validateForm = (): string | null => {
    const liveAvailability =
      liveScheduleAvailability ?? getOrderingAvailability();
    if (!liveAvailability.isOpen) {
      return liveAvailability.message;
    }
    if (!authUser) {
      return "Please log in or create an account to submit your order.";
    }
    if (!effectiveFullName.trim() || effectiveFullName.trim().length < 2) {
      return "Please enter your full name.";
    }
    const digitsOnly = effectivePhone.replace(/\D/g, "");
    if (digitsOnly.length < 10) {
      return "Please enter a valid 10-digit mobile number.";
    }
    if (orderType === "delivery" && effectiveAddress.trim().length < 5) {
      return "Please enter your delivery address (hostel, room, or street).";
    }
    if (orderType === "delivery" && effectiveLandmark.trim().length < 2) {
      return "Please enter a nearby landmark.";
    }
    if (belowMinimum) {
      return `Minimum order amount is ₹${CHECKOUT_CONFIG.minimumOrderInr}.`;
    }
    return null;
  };

  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }
    setErrorMessage(null);
    setIsReviewStep(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmitOrder = async () => {
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({
            mealId: item.meal.id,
            sizeId: item.selectedSize?.id,
            quantity: item.quantity,
            selectedOptionIds: item.selectedCustomizations?.map((c) => ({
              groupId: c.groupId,
              optionId: c.optionId,
            })),
          })),
          customer: {
            fullName: effectiveFullName.trim(),
            phone: effectivePhone.trim(),
            orderType,
            deliveryAddress:
              orderType === "delivery" ? effectiveAddress.trim() : undefined,
            landmark: effectiveLandmark.trim() || undefined,
            orderInstructions: orderInstructions.trim() || undefined,
          },
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        order?: DatabaseOrder;
      };

      if (!response.ok || !data.order) {
        setErrorMessage(data.error ?? "Unable to submit order.");
        return;
      }

      clearCart();
      setPendingPaymentOrder(data.order);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not submit order."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-mb-cream">
      <Navbar />

      <main id="main-content" className="flex-1 py-10 md:py-14">
        <div className="mb-container">
          {submittedOrderNumber ? (
            <Card padding="lg" className="max-w-lg mx-auto text-center space-y-5">
              <div className="h-16 w-16 rounded-2xl bg-mb-tint text-mb-forest flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-8 w-8 text-mb-green" />
              </div>
              <div className="space-y-2">
                <p className="text-xs font-heading font-bold uppercase tracking-wider text-mb-green">
                  Order ID: {submittedOrderNumber} · Payment Under Review
                </p>
                <h1 className="font-heading text-2xl font-bold text-mb-forest">
                  Payment details submitted successfully. Your payment is waiting
                  for verification.
                </h1>
                <p className="text-sm text-mb-muted leading-relaxed">
                  Our MuscleBuddy team will verify your UPI transaction and
                  confirm your order shortly.
                </p>
              </div>
              {emailNotifyFailed && submittedOrderId && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-left space-y-2">
                  <p className="text-xs text-amber-950 font-medium">
                    Your order is saved as PENDING, but the email alert to
                    MuscleBuddy failed: {emailNotifyFailed}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isRetryingNotify}
                    onClick={async () => {
                      setIsRetryingNotify(true);
                      try {
                        const retryRes = await fetch(
                          "/api/orders/retry-notification",
                          {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ orderId: submittedOrderId }),
                          }
                        );
                        const retryData = (await retryRes.json()) as {
                          sent?: boolean;
                          error?: string;
                        };
                        if (retryRes.ok && retryData.sent) {
                          setEmailNotifyFailed(null);
                        } else if (retryData.error) {
                          setEmailNotifyFailed(retryData.error);
                        }
                      } finally {
                        setIsRetryingNotify(false);
                      }
                    }}
                  >
                    {isRetryingNotify
                      ? "Retrying notification..."
                      : "Retry Team Notification"}
                  </Button>
                </div>
              )}
              <Link href="/orders" className="inline-block">
                <Button variant="primary" size="lg">
                  Go to My Orders
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </Card>
          ) : pendingPaymentOrder ? (
            <UpiPaymentSection
              order={pendingPaymentOrder}
              onPaymentSubmitted={({ order, adminEmailNotification }) => {
                setPendingPaymentOrder(null);
                setSubmittedOrderNumber(order.order_number);
                setSubmittedOrderId(order.id);
                if (
                  adminEmailNotification &&
                  !adminEmailNotification.sent &&
                  !adminEmailNotification.skipped
                ) {
                  setEmailNotifyFailed(
                    adminEmailNotification.error ??
                      "Could not deliver Gmail verification alert to MuscleBuddy."
                  );
                } else {
                  setEmailNotifyFailed(null);
                  setTimeout(() => {
                    router.push("/orders");
                  }, 1800);
                }
              }}
            />
          ) : !isHydrated || isLoading ? (
            <Card padding="lg" className="max-w-lg mx-auto text-center">
              <p className="text-sm text-mb-muted">Loading your checkout...</p>
            </Card>
          ) : items.length === 0 ? (
            <Card padding="lg" className="max-w-lg mx-auto text-center">
              <div className="h-16 w-16 rounded-2xl bg-mb-tint text-mb-forest flex items-center justify-center mx-auto mb-4">
                <ShoppingBag className="h-8 w-8 text-mb-green" />
              </div>
              <h1 className="font-heading text-2xl font-bold text-mb-forest">
                Your cart is empty
              </h1>
              <p className="mt-2 text-sm text-mb-muted leading-relaxed">
                Browse our fresh protein bowls and healthy meals to add items
                before checking out.
              </p>
              <Link href="/#menu" className="inline-block mt-6">
                <Button variant="primary" size="lg">
                  Explore Menu
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </Card>
          ) : !authUser ? (
            <Card padding="lg" className="max-w-lg mx-auto text-center space-y-5">
              <div className="h-16 w-16 rounded-2xl bg-mb-tint text-mb-forest flex items-center justify-center mx-auto">
                <Lock className="h-8 w-8 text-mb-green" />
              </div>
              <div>
                <h1 className="font-heading text-2xl font-bold text-mb-forest">
                  Login to Place Your Order
                </h1>
                <p className="mt-2 text-sm text-mb-muted leading-relaxed">
                  Sign in or create a MuscleBuddy account so we can save your
                  order and show live approval updates on your My Orders page.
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
          ) : (
            <div>
              <div className="mb-8">
                <Link
                  href="/#menu"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-mb-green hover:text-mb-forest mb-3"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Menu
                </Link>
                <h1 className="font-heading text-3xl sm:text-4xl font-bold text-mb-forest">
                  {isReviewStep ? "Review Your Order" : "Checkout"}
                </h1>
                <p className="mt-1 text-sm text-mb-muted">
                  {isReviewStep
                    ? "Confirm your details below. Our team will review and approve your order shortly."
                    : "Choose Pickup or Home Delivery near IIT Patna Main Gate 1."}
                </p>
              </div>

              {!orderingAvailability.isOpen && (
                <div
                  role="status"
                  className="mb-6 rounded-2xl bg-amber-50 border border-amber-300 px-4 py-3.5 flex items-start gap-3 text-sm text-amber-950"
                >
                  <AlertCircle className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
                  <div>
                    <p className="font-heading font-bold">
                      Ordering Currently Closed ({orderingAvailability.hoursLabel})
                    </p>
                    <p className="text-xs text-amber-900 mt-0.5">
                      {orderingAvailability.message}
                    </p>
                  </div>
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="mb-6 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 flex items-center gap-2.5 text-sm text-red-900"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7">
                  {!isReviewStep ? (
                    <Card padding="lg">
                      <form
                        onSubmit={handleProceedToReview}
                        className="space-y-6"
                      >
                        <div>
                          <label className="block font-heading text-sm font-bold text-mb-forest mb-2.5">
                            Order Type
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <button
                              type="button"
                              onClick={() => setOrderType("delivery")}
                              className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                                orderType === "delivery"
                                  ? "bg-mb-tint border-mb-forest"
                                  : "bg-mb-white border-mb-border hover:bg-mb-cream/60"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="inline-flex items-center gap-2 font-heading text-sm font-bold text-mb-forest">
                                  <Truck className="h-4 w-4 text-mb-green" />
                                  Home Delivery
                                </span>
                                <span className="text-xs font-semibold text-mb-green">
                                  {CHECKOUT_CONFIG.deliveryFeeInr > 0
                                    ? `₹${CHECKOUT_CONFIG.deliveryFeeInr}`
                                    : "Free"}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-mb-muted">
                                ~{CHECKOUT_CONFIG.estimatedDeliveryMins} mins to
                                your hostel or address
                              </p>
                            </button>

                            <button
                              type="button"
                              onClick={() => setOrderType("pickup")}
                              className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                                orderType === "pickup"
                                  ? "bg-mb-tint border-mb-forest"
                                  : "bg-mb-white border-mb-border hover:bg-mb-cream/60"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="inline-flex items-center gap-2 font-heading text-sm font-bold text-mb-forest">
                                  <Store className="h-4 w-4 text-mb-green" />
                                  Pickup
                                </span>
                                <span className="text-xs font-semibold text-mb-green">
                                  Free
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-mb-muted">
                                Ready in ~{CHECKOUT_CONFIG.estimatedPickupMins}{" "}
                                mins at Main Gate 1
                              </p>
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="fullName"
                              className="block text-sm font-medium text-mb-charcoal mb-1.5"
                            >
                              Full Name <span className="text-red-600">*</span>
                            </label>
                            <input
                              id="fullName"
                              type="text"
                              required
                              value={effectiveFullName}
                              onChange={(e) => setFullName(e.target.value)}
                              placeholder="e.g. Ankit Kumar"
                              className="w-full h-11 px-3.5 rounded-xl bg-mb-white border border-mb-border text-sm focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="phone"
                              className="block text-sm font-medium text-mb-charcoal mb-1.5"
                            >
                              Mobile Number{" "}
                              <span className="text-red-600">*</span>
                            </label>
                            <input
                              id="phone"
                              type="tel"
                              required
                              value={effectivePhone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="10-digit mobile number"
                              className="w-full h-11 px-3.5 rounded-xl bg-mb-white border border-mb-border text-sm focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
                            />
                          </div>
                        </div>

                        {orderType === "pickup" ? (
                          <div className="rounded-2xl bg-mb-cream p-4 border border-mb-border flex items-start gap-3">
                            <MapPin className="h-5 w-5 text-mb-green shrink-0 mt-0.5" />
                            <div>
                              <p className="font-heading text-sm font-bold text-mb-forest">
                                Pickup Point
                              </p>
                              <p className="text-xs text-mb-muted mt-0.5">
                                {CHECKOUT_CONFIG.pickupLocation}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div>
                              <label
                                htmlFor="deliveryAddress"
                                className="block text-sm font-medium text-mb-charcoal mb-1.5"
                              >
                                Delivery Address{" "}
                                <span className="text-red-600">*</span>
                              </label>
                              <textarea
                                id="deliveryAddress"
                                rows={2}
                                required
                                value={effectiveAddress}
                                onChange={(e) =>
                                  setDeliveryAddress(e.target.value)
                                }
                                placeholder="Hostel / Block / Room No. or Street Address"
                                className="w-full p-3.5 rounded-xl bg-mb-white border border-mb-border text-sm focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor="landmark"
                                className="block text-sm font-medium text-mb-charcoal mb-1.5"
                              >
                                Nearby Landmark{" "}
                                <span className="text-red-600">*</span>
                              </label>
                              <input
                                id="landmark"
                                type="text"
                                required
                                value={effectiveLandmark}
                                onChange={(e) => setLandmark(e.target.value)}
                                placeholder="e.g. Near IIT Patna Main Gate 1"
                                className="w-full h-11 px-3.5 rounded-xl bg-mb-white border border-mb-border text-sm focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
                              />
                            </div>
                          </>
                        )}

                        <div>
                          <label
                            htmlFor="instructions"
                            className="block text-sm font-medium text-mb-charcoal mb-1.5"
                          >
                            Order Instructions (Optional)
                          </label>
                          <textarea
                            id="instructions"
                            rows={2}
                            value={orderInstructions}
                            onChange={(e) =>
                              setOrderInstructions(e.target.value)
                            }
                            placeholder="Call on arrival, extra cutlery, etc."
                            className="w-full p-3.5 rounded-xl bg-mb-white border border-mb-border text-sm focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
                          />
                        </div>

                        <Button
                          type="submit"
                          variant="primary"
                          size="lg"
                          fullWidth
                          disabled={belowMinimum}
                        >
                          Review Complete Order
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </form>
                    </Card>
                  ) : (
                    <Card padding="lg" className="space-y-6">
                      <div className="flex items-center justify-between border-b border-mb-border pb-4">
                        <h2 className="font-heading text-xl font-bold text-mb-forest">
                          Confirm Details
                        </h2>
                        <button
                          type="button"
                          onClick={() => setIsReviewStep(false)}
                          className="text-xs font-semibold text-mb-green hover:text-mb-forest underline cursor-pointer"
                        >
                          Edit Details
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-xs text-mb-muted uppercase font-semibold">
                            Customer
                          </p>
                          <p className="font-semibold text-mb-forest mt-0.5">
                            {effectiveFullName}
                          </p>
                          <p className="text-mb-charcoal">{effectivePhone}</p>
                        </div>
                        <div>
                          <p className="text-xs text-mb-muted uppercase font-semibold">
                            {orderType === "pickup"
                              ? "Pickup Point"
                              : "Delivery Address"}
                          </p>
                          <p className="text-mb-charcoal mt-0.5">
                            {orderType === "pickup"
                              ? CHECKOUT_CONFIG.pickupLocation
                              : effectiveAddress}
                          </p>
                          {effectiveLandmark && orderType === "delivery" && (
                            <p className="text-xs text-mb-muted mt-0.5">
                              Landmark: {effectiveLandmark}
                            </p>
                          )}
                        </div>
                      </div>

                      {orderInstructions && (
                        <div className="rounded-xl bg-mb-cream p-3 border border-mb-border text-xs text-mb-charcoal">
                          <span className="font-semibold text-mb-forest">
                            Instructions:
                          </span>{" "}
                          {orderInstructions}
                        </div>
                      )}

                      <div className="rounded-2xl bg-mb-tint/70 border border-mb-leaf/40 p-4 flex items-start gap-3">
                        <ShieldCheck className="h-5 w-5 text-mb-green shrink-0 mt-0.5" />
                        <div className="text-xs text-mb-forest leading-relaxed">
                          <p className="font-heading font-bold text-sm">
                            Instant Kitchen Notification
                          </p>
                          <p className="mt-0.5 text-mb-charcoal">
                            Submitting your order sends it directly to
                            MuscleBuddy&apos;s kitchen. You&apos;ll see live
                            approval updates automatically on My Orders.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3">
                        <Button
                          variant="outline"
                          size="lg"
                          onClick={() => setIsReviewStep(false)}
                          className="sm:w-1/3"
                        >
                          Back
                        </Button>
                        <Button
                          variant="primary"
                          size="lg"
                          onClick={handleSubmitOrder}
                          disabled={isSubmitting || belowMinimum}
                          className="sm:w-2/3"
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Submitting Order...
                            </>
                          ) : (
                            `Submit Order · ₹${totalInr}`
                          )}
                        </Button>
                      </div>
                    </Card>
                  )}
                </div>

                {/* Order Summary Sidebar */}
                <div className="lg:col-span-5">
                  <Card padding="lg" className="space-y-4">
                    <h2 className="font-heading text-lg font-bold text-mb-forest border-b border-mb-border pb-3">
                      Order Summary ({items.length})
                    </h2>

                    <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                      {items.map((item) => (
                        <div
                          key={item.cartItemId}
                          className="flex gap-3 pb-3 border-b border-mb-border last:border-b-0 last:pb-0"
                        >
                          <div className="relative h-14 w-14 rounded-xl overflow-hidden border border-mb-border shrink-0">
                            <Image
                              src={item.meal.imageUrl}
                              alt={item.meal.name}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-heading text-sm font-bold text-mb-forest truncate">
                                  {item.meal.name}
                                </p>
                                {item.selectedSize && (
                                  <span className="text-[11px] font-semibold text-mb-green">
                                    Size: {item.selectedSize.label}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => removeItem(item.cartItemId)}
                                aria-label={`Remove ${item.meal.name}`}
                                className="text-mb-muted hover:text-red-700 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {item.selectedCustomizations &&
                              item.selectedCustomizations.length > 0 && (
                                <p className="text-[11px] text-mb-muted mt-0.5 line-clamp-2">
                                  {item.selectedCustomizations
                                    .map((c) => c.label)
                                    .join(", ")}
                                </p>
                              )}

                            <div className="mt-2 flex items-center justify-between">
                              <div className="inline-flex items-center gap-1 rounded-lg bg-mb-cream border border-mb-border p-0.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuantity(
                                      item.cartItemId,
                                      item.quantity - 1
                                    )
                                  }
                                  className="h-5 w-5 inline-flex items-center justify-center rounded text-mb-forest hover:bg-mb-white cursor-pointer"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="w-5 text-center text-xs font-bold text-mb-forest">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuantity(
                                      item.cartItemId,
                                      item.quantity + 1
                                    )
                                  }
                                  className="h-5 w-5 inline-flex items-center justify-center rounded text-mb-forest hover:bg-mb-white cursor-pointer"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>

                              <span className="mb-price text-sm">
                                ₹{item.unitPriceInr * item.quantity}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {belowMinimum && (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
                        Add <span className="font-bold">₹{amountNeeded}</span>{" "}
                        more to meet the ₹{CHECKOUT_CONFIG.minimumOrderInr}{" "}
                        minimum order requirement.
                      </div>
                    )}

                    <div className="pt-3 border-t border-mb-border space-y-2 text-sm">
                      <div className="flex justify-between text-mb-muted">
                        <span>Subtotal</span>
                        <span className="font-medium text-mb-charcoal">
                          ₹{subtotalInr}
                        </span>
                      </div>
                      <div className="flex justify-between text-mb-muted">
                        <span>
                          {orderType === "pickup"
                            ? "Pickup Charge"
                            : "Delivery Charge"}
                        </span>
                        <span className="font-medium text-mb-charcoal">
                          {deliveryFeeInr === 0 ? "Free" : `₹${deliveryFeeInr}`}
                        </span>
                      </div>
                      {orderType === "delivery" &&
                        CHECKOUT_CONFIG.freeDeliveryAboveInr &&
                        subtotalInr < CHECKOUT_CONFIG.freeDeliveryAboveInr && (
                          <p className="text-[11px] text-mb-green">
                            Free delivery on orders above ₹
                            {CHECKOUT_CONFIG.freeDeliveryAboveInr}
                          </p>
                        )}
                      <div className="pt-2.5 border-t border-mb-border flex justify-between items-baseline">
                        <span className="font-heading text-base font-bold text-mb-forest">
                          Final Total
                        </span>
                        <span className="mb-price text-2xl">₹{totalInr}</span>
                      </div>
                    </div>
                  </Card>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
