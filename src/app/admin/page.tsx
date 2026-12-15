"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BellOff,
  BellRing,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  ImageIcon,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import type { AdminOrderView } from "@/app/api/admin/orders/route";
import { Badge } from "@/components/ui/Badge";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CHECKOUT_CONFIG } from "@/config/checkoutConfig";
import {
  DAY_META,
  DEFAULT_ORDERING_SCHEDULE,
  type DayKey,
  type OrderingScheduleConfig,
} from "@/lib/orderingSchedule";

type FilterTab =
  | "PENDING_REVIEW"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "ALL"
  | "SCHEDULE";

const ORDER_STATUS_STYLES: Record<string, string> = {
  PENDING_PAYMENT: "bg-slate-100 text-slate-800 border-slate-300",
  PENDING: "bg-amber-50 text-amber-900 border-amber-300",
  PAYMENT_REVIEW: "bg-amber-50 text-amber-900 border-amber-300",
  APPROVED: "bg-emerald-50 text-emerald-900 border-emerald-300",
  PREPARING: "bg-sky-50 text-sky-900 border-sky-300",
  READY_FOR_PICKUP: "bg-teal-50 text-teal-900 border-teal-300",
  OUT_FOR_DELIVERY: "bg-indigo-50 text-indigo-900 border-indigo-300",
  DELIVERED: "bg-emerald-100 text-emerald-950 border-emerald-300",
  COMPLETED: "bg-emerald-100 text-emerald-950 border-emerald-300",
  REJECTED: "bg-red-50 text-red-900 border-red-300",
  CANCELLED: "bg-slate-100 text-slate-700 border-slate-300",
};

const PAYMENT_STATUS_STYLES: Record<string, string> = {
  NOT_SUBMITTED: "bg-slate-100 text-slate-700 border-slate-300",
  SUBMITTED: "bg-amber-100 text-amber-900 border-amber-300",
  VERIFIED: "bg-emerald-100 text-emerald-900 border-emerald-300",
  REJECTED: "bg-red-100 text-red-900 border-red-300",
};

export default function AdminDashboardPage() {
  const [orders, setOrders] = useState<AdminOrderView[]>([]);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [accessState, setAccessState] = useState<
    "ok" | "unauthenticated" | "error"
  >("ok");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpMaskedEmail, setOtpMaskedEmail] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [activeTab, setActiveTab] = useState<FilterTab>("PENDING_REVIEW");
  const [searchQuery, setSearchQuery] = useState("");

  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [rejectingOrderId, setRejectingOrderId] = useState<string | null>(null);
  const [rejectionReasons, setRejectionReasons] = useState<
    Record<string, string>
  >({});
  const [copiedUtrOrderId, setCopiedUtrOrderId] = useState<string | null>(null);
  const [previewScreenshot, setPreviewScreenshot] = useState<{
    orderNumber: string;
    url: string;
  } | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [ringSecondsLeft, setRingSecondsLeft] = useState(0);
  const [scheduleConfig, setScheduleConfig] = useState<OrderingScheduleConfig>(
    DEFAULT_ORDERING_SCHEDULE
  );
  const [scheduleAvailability, setScheduleAvailability] = useState<{
    isOpen: boolean;
    hoursLabel: string;
    message: string;
  } | null>(null);
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const knownPendingIdsRef = useRef<Set<string> | null>(null);
  const ringUntilRef = useRef<number>(0);

  const getBellAudio = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!audioRef.current) {
      const audio = new Audio("/sounds/order-bell.mp3");
      audio.loop = true;
      audio.preload = "auto";
      audio.volume = 1;
      audioRef.current = audio;
    }
    return audioRef.current;
  }, []);

  const playBellChime = useCallback(async () => {
    const audio = getBellAudio();
    if (!audio) return;
    try {
      await audio.play();
      setAudioBlocked(false);
    } catch {
      setAudioBlocked(true);
    }
  }, [getBellAudio]);

  const stopRinging = useCallback(() => {
    ringUntilRef.current = 0;
    setRingSecondsLeft(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, []);

  // Unlock browser audio on first click/tap/keypress anywhere on /admin
  useEffect(() => {
    const handleGesture = () => {
      const audio = getBellAudio();
      if (!audio) return;
      if (ringUntilRef.current > Date.now() && soundEnabled && audio.paused) {
        void playBellChime();
      } else if (audio.paused && audioBlocked) {
        void audio
          .play()
          .then(() => {
            audio.pause();
            audio.currentTime = 0;
            setAudioBlocked(false);
          })
          .catch(() => {});
      }
    };
    window.addEventListener("pointerdown", handleGesture, { passive: true });
    window.addEventListener("keydown", handleGesture, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", handleGesture);
      window.removeEventListener("keydown", handleGesture);
    };
  }, [getBellAudio, playBellChime, soundEnabled, audioBlocked]);

  const startRingingFor30Sec = useCallback(() => {
    ringUntilRef.current = Date.now() + 30_000;
    setRingSecondsLeft(30);
    if (soundEnabled) {
      void playBellChime();
    }
  }, [soundEnabled, playBellChime]);

  const loadOrders = useCallback(async (silent = false) => {
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setErrorMessage(null);

    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      const data = (await res.json()) as {
        orders?: AdminOrderView[];
        adminEmail?: string | null;
        error?: string;
      };

      if (res.status === 401 || res.status === 403) {
        setAccessState("unauthenticated");
        setAdminEmail(null);
        setOrders([]);
        return;
      }
      if (!res.ok) {
        setAccessState("error");
        setErrorMessage(data.error ?? "Could not load admin orders.");
        return;
      }

      setAccessState("ok");
      setAdminEmail(data.adminEmail ?? null);
      const nextOrders = data.orders ?? [];
      setOrders(nextOrders);

      const pendingIds = new Set(
        nextOrders
          .filter(
            (o) =>
              o.order_status === "PAYMENT_REVIEW" ||
              o.order_status === "PENDING"
          )
          .map((o) => o.id)
      );

      if (knownPendingIdsRef.current !== null) {
        const hasNewPending = Array.from(pendingIds).some(
          (id) => !knownPendingIdsRef.current!.has(id)
        );
        if (hasNewPending) {
          startRingingFor30Sec();
        } else if (pendingIds.size === 0) {
          stopRinging();
        }
      } else if (pendingIds.size > 0) {
        startRingingFor30Sec();
      }
      knownPendingIdsRef.current = pendingIds;
    } catch (err) {
      setAccessState("error");
      setErrorMessage(
        err instanceof Error ? err.message : "Network error loading orders."
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const res = await fetch("/api/admin/orders", { cache: "no-store" });
        const data = (await res.json()) as {
          orders?: AdminOrderView[];
          adminEmail?: string | null;
          error?: string;
        };
        if (!active) return;

        if (res.status === 401 || res.status === 403) {
          setAccessState("unauthenticated");
          setAdminEmail(null);
          setOrders([]);
          return;
        }
        if (!res.ok) {
          setAccessState("error");
          setErrorMessage(data.error ?? "Could not load admin orders.");
          return;
        }

        setAccessState("ok");
        setAdminEmail(data.adminEmail ?? null);
        const nextOrders = data.orders ?? [];
        setOrders(nextOrders);

        const pendingIds = new Set(
          nextOrders
            .filter(
              (o) =>
                o.order_status === "PAYMENT_REVIEW" ||
                o.order_status === "PENDING"
            )
            .map((o) => o.id)
        );
        knownPendingIdsRef.current = pendingIds;
        if (pendingIds.size > 0) {
          startRingingFor30Sec();
        }
      } catch (err) {
        if (!active) return;
        setAccessState("error");
        setErrorMessage(
          err instanceof Error ? err.message : "Network error loading orders."
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void init();
    return () => {
      active = false;
    };
  }, [startRingingFor30Sec]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const audio = getBellAudio();
    if (audio) {
      void audio
        .play()
        .then(() => {
          audio.pause();
          audio.currentTime = 0;
          setAudioBlocked(false);
        })
        .catch(() => {});
    }
    setLoginError(null);
    setIsLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        otpRequired?: boolean;
        maskedEmail?: string;
        adminEmail?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setLoginError(data.error ?? "Invalid admin credentials.");
        return;
      }

      if (data.otpRequired) {
        setOtpMaskedEmail(data.maskedEmail ?? loginEmail.trim());
        setOtpCode("");
        setOtpStep(true);
        return;
      }

      setLoginPassword("");
      await loadOrders(false);
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : "Network error during login."
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);
    try {
      const res = await fetch("/api/admin/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otp: otpCode.trim() }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        adminEmail?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setLoginError(data.error ?? "Invalid or expired OTP.");
        return;
      }

      setOtpStep(false);
      setOtpCode("");
      setLoginPassword("");
      await loadOrders(false);
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : "Network error verifying OTP."
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleAdminLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setAccessState("unauthenticated");
    setAdminEmail(null);
    setOrders([]);
  };

  // Load ordering schedule when admin is authenticated
  useEffect(() => {
    if (accessState !== "ok") return;
    let active = true;
    fetch("/api/admin/ordering-schedule", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            config?: OrderingScheduleConfig;
            availability?: {
              isOpen: boolean;
              hoursLabel: string;
              message: string;
            };
          } | null
        ) => {
          if (!active || !data) return;
          if (data.config) setScheduleConfig(data.config);
          if (data.availability) setScheduleAvailability(data.availability);
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [accessState]);

  const handleSaveSchedule = async () => {
    setFeedbackBanner(null);
    setIsSavingSchedule(true);
    try {
      const res = await fetch("/api/admin/ordering-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(scheduleConfig),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        config?: OrderingScheduleConfig;
        availability?: {
          isOpen: boolean;
          hoursLabel: string;
          message: string;
        };
      };
      if (!res.ok || !data.ok) {
        setFeedbackBanner({
          type: "error",
          text: data.error ?? "Could not save ordering schedule.",
        });
        return;
      }
      if (data.config) setScheduleConfig(data.config);
      if (data.availability) setScheduleAvailability(data.availability);
      setFeedbackBanner({
        type: "success",
        text: data.message ?? "Ordering schedule saved.",
      });
    } catch (err) {
      setFeedbackBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Network error while saving schedule.",
      });
    } finally {
      setIsSavingSchedule(false);
    }
  };

  const applySchedulePreset = (preset: "daily" | "sunday_only" | "weekend") => {
    setScheduleConfig((prev) => {
      const nextDays = { ...prev.days };
      for (const { key } of DAY_META) {
        const enabled =
          preset === "daily"
            ? true
            : preset === "sunday_only"
            ? key === "sun"
            : key === "sun" || key === "sat";
        nextDays[key] = {
          enabled,
          startTime: "08:00",
          endTime: "22:00",
        };
      }
      return { ...prev, isPaused: false, days: nextDays };
    });
  };

  const updateDaySchedule = (
    dayKey: DayKey,
    patch: Partial<{ enabled: boolean; startTime: string; endTime: string }>
  ) => {
    setScheduleConfig((prev) => ({
      ...prev,
      days: {
        ...prev.days,
        [dayKey]: {
          ...prev.days[dayKey],
          ...patch,
        },
      },
    }));
  };

  // Auto-refresh every 8 seconds while admin console is open to catch new orders quickly
  useEffect(() => {
    if (accessState !== "ok") return;
    const timer = setInterval(() => {
      void loadOrders(true);
    }, 8000);
    return () => clearInterval(timer);
  }, [accessState, loadOrders]);

  // Continuous MP3 bell loop for up to 30 seconds while ringSecondsLeft > 0
  useEffect(() => {
    if (ringSecondsLeft <= 0) return;

    if (soundEnabled && audioRef.current?.paused) {
      void playBellChime();
    }

    const tickTimer = setInterval(() => {
      const remaining = Math.ceil((ringUntilRef.current - Date.now()) / 1000);
      if (remaining <= 0) {
        stopRinging();
      } else {
        setRingSecondsLeft(remaining);
      }
    }, 1000);

    return () => {
      clearInterval(tickTimer);
    };
  }, [ringSecondsLeft, soundEnabled, playBellChime, stopRinging]);

  const counts = useMemo(() => {
    let pendingReview = 0;
    let inProgress = 0;
    let completed = 0;
    let verifiedRevenue = 0;

    for (const order of orders) {
      if (
        order.order_status === "PAYMENT_REVIEW" ||
        order.order_status === "PENDING"
      ) {
        pendingReview += 1;
      } else if (
        [
          "APPROVED",
          "PREPARING",
          "READY_FOR_PICKUP",
          "OUT_FOR_DELIVERY",
        ].includes(order.order_status)
      ) {
        inProgress += 1;
      } else if (
        ["DELIVERED", "COMPLETED", "REJECTED", "CANCELLED"].includes(
          order.order_status
        )
      ) {
        completed += 1;
      }

      if (order.payment_status === "VERIFIED") {
        verifiedRevenue += Number(order.total_amount || 0);
      }
    }

    return {
      pendingReview,
      inProgress,
      completed,
      all: orders.length,
      verifiedRevenue,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesTab =
        activeTab === "ALL"
          ? true
          : activeTab === "PENDING_REVIEW"
          ? order.order_status === "PAYMENT_REVIEW" ||
            order.order_status === "PENDING"
          : activeTab === "IN_PROGRESS"
          ? [
              "APPROVED",
              "PREPARING",
              "READY_FOR_PICKUP",
              "OUT_FOR_DELIVERY",
            ].includes(order.order_status)
          : ["DELIVERED", "COMPLETED", "REJECTED", "CANCELLED"].includes(
              order.order_status
            );

      if (!matchesTab) return false;
      if (!query) return true;

      const utr = order.latestPayment?.utr_number?.toLowerCase() ?? "";
      return (
        order.order_number.toLowerCase().includes(query) ||
        order.customer_name.toLowerCase().includes(query) ||
        order.customer_phone.toLowerCase().includes(query) ||
        utr.includes(query)
      );
    });
  }, [orders, activeTab, searchQuery]);

  const handleCopyUtr = async (orderId: string, utr: string) => {
    try {
      await navigator.clipboard.writeText(utr);
      setCopiedUtrOrderId(orderId);
      setTimeout(() => {
        setCopiedUtrOrderId((prev) => (prev === orderId ? null : prev));
      }, 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handlePaymentDecision = async (
    orderId: string,
    action: "APPROVE" | "REJECT"
  ) => {
    setFeedbackBanner(null);
    setBusyOrderId(orderId);
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderId)}/payment`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            rejectionReason:
              action === "REJECT"
                ? rejectionReasons[orderId]?.trim() || undefined
                : undefined,
          }),
        }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setFeedbackBanner({
          type: "error",
          text: data.error ?? "Could not update payment status.",
        });
        return;
      }

      setRejectingOrderId(null);
      stopRinging();
      setFeedbackBanner({
        type: "success",
        text:
          data.message ??
          (action === "APPROVE"
            ? "Payment confirmed and order approved."
            : "Order rejected."),
      });
      if (action === "APPROVE" && counts.pendingReview <= 1) {
        setActiveTab("IN_PROGRESS");
      }
      await loadOrders(true);
    } catch (err) {
      setFeedbackBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Network error while updating payment.",
      });
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleAdvanceStage = async (orderId: string, targetStatus: string) => {
    setFeedbackBanner(null);
    setBusyOrderId(orderId);
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderId)}/stage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetStatus }),
        }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setFeedbackBanner({
          type: "error",
          text: data.error ?? "Could not update order stage.",
        });
        return;
      }

      setFeedbackBanner({
        type: "success",
        text: data.message ?? "Order stage updated.",
      });
      await loadOrders(true);
    } catch (err) {
      setFeedbackBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Network error while updating order stage.",
      });
    } finally {
      setBusyOrderId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-mb-cream">
      {/* Dedicated Admin Header (separate from customer navbar) */}
      <header className="sticky top-0 z-40 bg-mb-forest text-white border-b border-white/10 shadow-sm">
        <div className="mb-container max-w-5xl h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo variant="light" size="sm" href="/admin" />
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-[11px] font-heading font-bold uppercase tracking-wider text-mb-leaf">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Portal
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {accessState === "ok" && (
              <button
                type="button"
                onClick={() =>
                  setActiveTab((prev) =>
                    prev === "SCHEDULE" ? "PENDING_REVIEW" : "SCHEDULE"
                  )
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-heading font-semibold transition-colors cursor-pointer ${
                  activeTab === "SCHEDULE"
                    ? "bg-mb-leaf text-mb-forest"
                    : "bg-white/10 hover:bg-white/20 text-white"
                }`}
                title="Open or close ordering days and hours"
              >
                <CalendarClock className="h-3.5 w-3.5" />
                <span className="hidden md:inline">
                  Order Schedule
                  {scheduleAvailability
                    ? ` (${scheduleAvailability.isOpen ? "Open" : "Closed"})`
                    : ""}
                </span>
                <span
                  className={`h-2 w-2 rounded-full ${
                    scheduleAvailability?.isOpen
                      ? "bg-emerald-400"
                      : "bg-red-400"
                  }`}
                />
              </button>
            )}
            {accessState === "ok" && (
              <button
                type="button"
                onClick={() => {
                  if (soundEnabled) {
                    setSoundEnabled(false);
                    stopRinging();
                  } else {
                    setSoundEnabled(true);
                    void playBellChime();
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-heading font-semibold transition-colors cursor-pointer ${
                  ringSecondsLeft > 0 && soundEnabled
                    ? "bg-amber-400 text-mb-forest animate-pulse"
                    : soundEnabled
                    ? "bg-white/10 hover:bg-white/20 text-mb-leaf"
                    : "bg-white/10 hover:bg-white/20 text-white/60"
                }`}
                title={
                  soundEnabled
                    ? "Bell alerts enabled (click to mute)"
                    : "Bell alerts muted (click to enable)"
                }
              >
                {soundEnabled ? (
                  <BellRing className="h-3.5 w-3.5" />
                ) : (
                  <BellOff className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">
                  {soundEnabled ? "Bell On" : "Muted"}
                </span>
              </button>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-heading font-semibold text-white/85 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Storefront</span>
            </Link>
            {accessState === "ok" && (
              <button
                type="button"
                onClick={() => void handleAdminLogout()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-heading font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1 py-8 sm:py-10">
        <div className="mb-container max-w-5xl space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-heading font-bold uppercase tracking-wider text-mb-green mb-1">
                <ShieldCheck className="h-4 w-4" />
                Secured Admin Console
              </div>
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-mb-forest">
                Payment Verification &amp; Orders
              </h1>
              {adminEmail && accessState === "ok" && (
                <p className="text-xs text-mb-muted mt-1">
                  Verified admin session: <strong>{adminEmail}</strong>
                </p>
              )}
            </div>

            {accessState === "ok" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadOrders(true)}
                disabled={isRefreshing}
                className="self-start sm:self-auto"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
                />
                {isRefreshing ? "Refreshing..." : "Refresh Orders"}
              </Button>
            )}
          </div>

          {isLoading ? (
            <Card padding="lg" className="text-center py-14 space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-mb-green mx-auto" />
              <p className="text-sm text-mb-muted">
                Verifying admin session...
              </p>
            </Card>
          ) : accessState === "unauthenticated" ? (
            <Card padding="lg" className="max-w-md mx-auto space-y-5">
              <div className="text-center space-y-2">
                <div className="h-12 w-12 rounded-2xl bg-mb-tint text-mb-forest flex items-center justify-center mx-auto">
                  {otpStep ? (
                    <ShieldCheck className="h-6 w-6" />
                  ) : (
                    <Lock className="h-6 w-6" />
                  )}
                </div>
                <h2 className="font-heading text-xl font-bold text-mb-forest">
                  {otpStep ? "Enter Verification OTP" : "Admin Portal Sign-In"}
                </h2>
                <p className="text-xs sm:text-sm text-mb-muted">
                  {otpStep
                    ? `We sent a 6-digit login code to ${otpMaskedEmail}. Enter it below within 5 minutes.`
                    : "Separate from customer accounts. Sign in with your MuscleBuddy admin credentials to receive an email OTP."}
                </p>
              </div>

              {otpStep ? (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="admin-otp"
                      className="block text-xs font-heading font-bold text-mb-forest"
                    >
                      6-Digit Email OTP
                    </label>
                    <input
                      id="admin-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                      value={otpCode}
                      onChange={(e) =>
                        setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="000000"
                      className="w-full rounded-xl border border-mb-border bg-mb-white px-3.5 py-3 text-center font-mono text-xl font-bold tracking-[0.35em] text-mb-forest focus:outline-none focus:ring-2 focus:ring-mb-leaf"
                    />
                  </div>

                  {loginError && (
                    <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800 font-medium">
                      {loginError}
                    </div>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    fullWidth
                    disabled={isLoggingIn || otpCode.length !== 6}
                  >
                    {isLoggingIn ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Verifying OTP...
                      </>
                    ) : (
                      "Verify OTP & Sign In"
                    )}
                  </Button>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      type="button"
                      disabled={isLoggingIn}
                      onClick={() => {
                        setOtpStep(false);
                        setOtpCode("");
                        setLoginError(null);
                      }}
                      className="text-mb-muted hover:text-mb-forest underline cursor-pointer"
                    >
                      Back to Password
                    </button>
                    <button
                      type="button"
                      disabled={isLoggingIn}
                      onClick={(e) => void handleAdminLogin(e)}
                      className="font-semibold text-mb-green hover:text-mb-forest underline cursor-pointer"
                    >
                      Resend OTP
                    </button>
                  </div>
                </form>
              ) : (
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-heading font-bold text-mb-forest"
                  >
                    Admin Email
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="Musclebuddy.in@gmail.com"
                    className="w-full rounded-xl border border-mb-border bg-mb-white px-3.5 py-2.5 text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-mb-leaf"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-heading font-bold text-mb-forest"
                  >
                    Admin Password
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="off"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter admin password"
                      className="w-full rounded-xl border border-mb-border bg-mb-white pl-3.5 pr-10 py-2.5 text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-mb-leaf"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-mb-muted hover:text-mb-forest cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {loginError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800 font-medium">
                    {loginError}
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  fullWidth
                  disabled={isLoggingIn}
                >
                  {isLoggingIn ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending OTP...
                    </>
                  ) : (
                    "Send Login OTP"
                  )}
                </Button>
              </form>
              )}
            </Card>
          ) : accessState === "error" ? (
            <Card padding="lg" className="text-center py-10 space-y-3">
              <p className="text-sm text-red-700 font-medium">
                {errorMessage ?? "Failed to load orders."}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadOrders(false)}
              >
                Try Again
              </Button>
            </Card>
          ) : (
            <>
              {/* Active 30-Second Ringing New Order Alert */}
              {ringSecondsLeft > 0 && counts.pendingReview > 0 && (
                <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-amber-400 text-mb-forest flex items-center justify-center shrink-0 animate-bounce">
                      <BellRing className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-heading text-sm font-extrabold text-amber-950">
                        New Order Waiting for Confirmation! ({counts.pendingReview}{" "}
                        pending)
                      </p>
                      <p className="text-xs text-amber-900">
                        {soundEnabled
                          ? `Bell ringing continuously (${ringSecondsLeft}s remaining) until confirmed or rejected.`
                          : "Bell sound is muted — confirm or reject the order below."}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {audioBlocked && soundEnabled && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => void playBellChime()}
                      >
                        <BellRing className="h-3.5 w-3.5" />
                        Enable Sound
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={stopRinging}
                      className="!border-amber-400 !bg-white !text-amber-950"
                    >
                      <BellOff className="h-3.5 w-3.5" />
                      Stop Bell
                    </Button>
                  </div>
                </div>
              )}

              {/* Feedback Banner */}
              {feedbackBanner && (
                <div
                  className={`rounded-2xl border px-4 py-3 text-sm font-medium flex items-center justify-between gap-3 ${
                    feedbackBanner.type === "success"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : "bg-red-50 border-red-200 text-red-900"
                  }`}
                >
                  <span>{feedbackBanner.text}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    {feedbackBanner.type === "success" &&
                      activeTab !== "IN_PROGRESS" &&
                      counts.inProgress > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("IN_PROGRESS")}
                          className="text-xs font-heading font-bold underline cursor-pointer"
                        >
                          Open In Kitchen &amp; Delivery &rarr;
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => setFeedbackBanner(null)}
                      className="text-xs underline opacity-80 hover:opacity-100 cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}

              {/* KPI Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <Card padding="md" className="border-amber-200 bg-amber-50/70">
                  <p className="text-xs font-semibold text-amber-900/80">
                    Needs Payment Check
                  </p>
                  <p className="font-heading text-2xl font-extrabold text-amber-950 mt-1">
                    {counts.pendingReview}
                  </p>
                </Card>
                <Card padding="md" className="border-mb-border bg-mb-white">
                  <p className="text-xs font-semibold text-mb-muted">
                    In Kitchen / Delivery
                  </p>
                  <p className="font-heading text-2xl font-extrabold text-mb-forest mt-1">
                    {counts.inProgress}
                  </p>
                </Card>
                <Card padding="md" className="border-mb-border bg-mb-white">
                  <p className="text-xs font-semibold text-mb-muted">
                    Completed / Closed
                  </p>
                  <p className="font-heading text-2xl font-extrabold text-mb-forest mt-1">
                    {counts.completed}
                  </p>
                </Card>
                <Card padding="md" className="border-emerald-200 bg-emerald-50/60">
                  <p className="text-xs font-semibold text-emerald-900/80">
                    Verified Revenue
                  </p>
                  <p className="font-heading text-2xl font-extrabold text-emerald-950 mt-1">
                    ₹{counts.verifiedRevenue}
                  </p>
                </Card>
              </div>

              {/* Filter Tabs + Search */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      {
                        id: "PENDING_REVIEW",
                        label: `Pending Verification (${counts.pendingReview})`,
                      },
                      {
                        id: "IN_PROGRESS",
                        label: `In Kitchen & Delivery (${counts.inProgress})`,
                      },
                      {
                        id: "COMPLETED",
                        label: `Completed / Rejected (${counts.completed})`,
                      },
                      { id: "ALL", label: `All (${counts.all})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-heading font-semibold border transition-colors cursor-pointer ${
                        activeTab === tab.id
                          ? "bg-mb-forest text-white border-mb-forest"
                          : "bg-mb-white text-mb-charcoal border-mb-border hover:bg-mb-tint/60"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {activeTab !== "SCHEDULE" && (
                  <div className="relative w-full md:w-72">
                    <Search className="h-4 w-4 text-mb-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search Order #, Name, Phone, UTR..."
                      className="w-full rounded-xl border border-mb-border bg-mb-white pl-9 pr-3 py-2 text-xs sm:text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-mb-leaf"
                    />
                  </div>
                )}
              </div>

              {activeTab === "SCHEDULE" ? (
                <Card padding="lg" className="space-y-6 border-mb-border">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-mb-border">
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-xl bg-mb-tint text-mb-forest flex items-center justify-center shrink-0">
                        <CalendarClock className="h-5 w-5 text-mb-green" />
                      </div>
                      <div>
                        <h2 className="font-heading text-lg font-extrabold text-mb-forest">
                          Order Receiving Schedule (IST)
                        </h2>
                        <p className="text-xs sm:text-sm text-mb-muted">
                          Choose which days and hours customers can place orders
                          (for example, Sunday 8:00 AM to 10:00 PM).
                        </p>
                      </div>
                    </div>

                    {scheduleAvailability && (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-heading font-bold border self-start sm:self-auto ${
                          scheduleAvailability.isOpen
                            ? "bg-emerald-50 text-emerald-900 border-emerald-300"
                            : "bg-red-50 text-red-900 border-red-300"
                        }`}
                      >
                        {scheduleAvailability.isOpen
                          ? "Currently Open"
                          : "Currently Closed"}
                      </span>
                    )}
                  </div>

                  {scheduleAvailability && (
                    <div
                      className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium ${
                        scheduleAvailability.isOpen
                          ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                          : "bg-amber-50/80 border-amber-200 text-amber-950"
                      }`}
                    >
                      {scheduleAvailability.message}
                    </div>
                  )}

                  {/* Quick Pause Toggle */}
                  <div className="rounded-xl bg-mb-cream/70 border border-mb-border p-4 space-y-3">
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <div>
                        <p className="font-heading text-sm font-bold text-mb-forest">
                          Pause All Orders Immediately
                        </p>
                        <p className="text-xs text-mb-muted">
                          Temporarily stop accepting orders regardless of the
                          weekly schedule below.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={scheduleConfig.isPaused}
                        onChange={(e) =>
                          setScheduleConfig((prev) => ({
                            ...prev,
                            isPaused: e.target.checked,
                          }))
                        }
                        className="h-5 w-5 accent-mb-forest cursor-pointer"
                      />
                    </label>

                    {scheduleConfig.isPaused && (
                      <input
                        type="text"
                        value={scheduleConfig.pauseNote}
                        onChange={(e) =>
                          setScheduleConfig((prev) => ({
                            ...prev,
                            pauseNote: e.target.value,
                          }))
                        }
                        placeholder="Optional message for customers (e.g., Kitchen closed for today, back tomorrow at 8 AM)"
                        className="w-full rounded-xl border border-mb-border bg-white px-3.5 py-2 text-xs sm:text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-mb-leaf"
                      />
                    )}
                  </div>

                  {/* Quick Presets */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-heading font-bold text-mb-muted mr-1">
                      Quick Presets:
                    </span>
                    <button
                      type="button"
                      onClick={() => applySchedulePreset("daily")}
                      className="px-3 py-1.5 rounded-lg border border-mb-border bg-mb-white hover:bg-mb-tint text-xs font-semibold text-mb-forest cursor-pointer"
                    >
                      Daily (8 AM – 10 PM)
                    </button>
                    <button
                      type="button"
                      onClick={() => applySchedulePreset("sunday_only")}
                      className="px-3 py-1.5 rounded-lg border border-mb-border bg-mb-white hover:bg-mb-tint text-xs font-semibold text-mb-forest cursor-pointer"
                    >
                      Sunday Only (8 AM – 10 PM)
                    </button>
                    <button
                      type="button"
                      onClick={() => applySchedulePreset("weekend")}
                      className="px-3 py-1.5 rounded-lg border border-mb-border bg-mb-white hover:bg-mb-tint text-xs font-semibold text-mb-forest cursor-pointer"
                    >
                      Sat &amp; Sun (8 AM – 10 PM)
                    </button>
                  </div>

                  {/* 7-Day Schedule Editor */}
                  <div className="divide-y divide-mb-border rounded-xl border border-mb-border overflow-hidden">
                    {DAY_META.map(({ key, label }) => {
                      const day = scheduleConfig.days[key];
                      return (
                        <div
                          key={key}
                          className={`p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            day.enabled ? "bg-mb-white" : "bg-mb-cream/40"
                          }`}
                        >
                          <label className="flex items-center gap-3 cursor-pointer min-w-[140px]">
                            <input
                              type="checkbox"
                              checked={day.enabled}
                              onChange={(e) =>
                                updateDaySchedule(key, {
                                  enabled: e.target.checked,
                                })
                              }
                              className="h-4 w-4 accent-mb-forest cursor-pointer"
                            />
                            <span
                              className={`font-heading text-sm font-bold ${
                                day.enabled
                                  ? "text-mb-forest"
                                  : "text-mb-muted"
                              }`}
                            >
                              {label}
                            </span>
                          </label>

                          {day.enabled ? (
                            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                              <input
                                type="time"
                                value={day.startTime}
                                onChange={(e) =>
                                  updateDaySchedule(key, {
                                    startTime: e.target.value,
                                  })
                                }
                                aria-label={`${label} opening time`}
                                className="rounded-lg border border-mb-border bg-mb-cream/40 px-2.5 py-1.5 text-xs sm:text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-mb-leaf"
                              />
                              <span className="text-mb-muted">to</span>
                              <input
                                type="time"
                                value={day.endTime}
                                onChange={(e) =>
                                  updateDaySchedule(key, {
                                    endTime: e.target.value,
                                  })
                                }
                                aria-label={`${label} closing time`}
                                className="rounded-lg border border-mb-border bg-mb-cream/40 px-2.5 py-1.5 text-xs sm:text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-mb-leaf"
                              />
                            </div>
                          ) : (
                            <span className="text-xs font-semibold text-mb-muted">
                              Closed all day
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="primary"
                      size="md"
                      disabled={isSavingSchedule}
                      onClick={() => void handleSaveSchedule()}
                    >
                      {isSavingSchedule ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Saving Schedule...
                        </>
                      ) : (
                        "Save Order Schedule"
                      )}
                    </Button>
                  </div>
                </Card>
              ) : filteredOrders.length === 0 ? (
                <Card padding="lg" className="text-center py-12 space-y-2">
                  <p className="font-heading text-base font-bold text-mb-forest">
                    No matching orders
                  </p>
                  <p className="text-xs sm:text-sm text-mb-muted">
                    Orders waiting for UPI payment verification will appear
                    under Pending Verification.
                  </p>
                </Card>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((order) => {
                    const isBusy = busyOrderId === order.id;
                    const canConfirmPayment =
                      order.order_status === "PAYMENT_REVIEW" ||
                      order.order_status === "PENDING";
                    const canRejectOnly =
                      order.order_status === "PENDING_PAYMENT";
                    const isRejectOpen = rejectingOrderId === order.id;
                    const phoneDigits = order.customer_phone.replace(/\D/g, "");
                    const whatsappHref =
                      phoneDigits.length === 10
                        ? `https://wa.me/91${phoneDigits}`
                        : `https://wa.me/${phoneDigits}`;

                    return (
                      <Card
                        key={order.id}
                        padding="lg"
                        className="space-y-4 border-mb-border"
                      >
                        {/* Top Row */}
                        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-mb-border">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="font-heading text-lg font-extrabold text-mb-forest">
                                {order.order_number}
                              </h2>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-heading font-bold border ${
                                  ORDER_STATUS_STYLES[order.order_status] ??
                                  "bg-slate-100 text-slate-800 border-slate-300"
                                }`}
                              >
                                <Clock className="h-3 w-3" />
                                {order.order_status.replaceAll("_", " ")}
                              </span>
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-heading font-bold border ${
                                  PAYMENT_STATUS_STYLES[order.payment_status] ??
                                  "bg-slate-100 text-slate-800 border-slate-300"
                                }`}
                              >
                                Payment:{" "}
                                {order.payment_status.replaceAll("_", " ")}
                              </span>
                            </div>
                            <p className="text-xs text-mb-muted mt-1">
                              Placed{" "}
                              {new Date(order.created_at).toLocaleString(
                                "en-IN",
                                {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                }
                              )}
                            </p>
                          </div>

                          <div className="text-left sm:text-right">
                            <p className="text-xs text-mb-muted">Total Amount</p>
                            <p className="font-heading text-xl font-extrabold text-mb-forest">
                              ₹{order.total_amount}
                            </p>
                          </div>
                        </div>

                        {/* Customer + Fulfillment Info */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm pb-4 border-b border-mb-border">
                          <div className="space-y-0.5">
                            <p className="text-xs font-medium text-mb-muted">
                              Customer
                            </p>
                            <p className="font-semibold text-mb-charcoal">
                              {order.customer_name}
                            </p>
                            {order.customer_email && (
                              <p className="text-xs text-mb-muted break-all">
                                {order.customer_email}
                              </p>
                            )}
                          </div>

                          <div className="space-y-0.5">
                            <p className="text-xs font-medium text-mb-muted">
                              Phone
                            </p>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <a
                                href={`tel:${order.customer_phone}`}
                                className="inline-flex items-center gap-1 font-semibold text-mb-forest hover:underline"
                              >
                                <Phone className="h-3.5 w-3.5 text-mb-green" />
                                {order.customer_phone}
                              </a>
                              {phoneDigits.length >= 10 && (
                                <a
                                  href={whatsappHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-mb-green hover:underline"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  WhatsApp
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="space-y-0.5">
                            <p className="text-xs font-medium text-mb-muted">
                              Fulfillment
                            </p>
                            <p className="font-semibold text-mb-forest inline-flex items-center gap-1.5">
                              {order.order_type === "pickup" ? (
                                <Store className="h-3.5 w-3.5 text-mb-green" />
                              ) : (
                                <Truck className="h-3.5 w-3.5 text-mb-green" />
                              )}
                              {order.order_type === "pickup"
                                ? "Kitchen Pickup"
                                : "Home Delivery"}
                            </p>
                            <p className="text-xs text-mb-muted flex items-start gap-1">
                              <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-mb-leaf" />
                              <span>
                                {order.order_type === "pickup"
                                  ? CHECKOUT_CONFIG.pickupLocation
                                  : `${order.delivery_address ?? ""}${
                                      order.landmark
                                        ? ` (${order.landmark})`
                                        : ""
                                    }`}
                              </span>
                            </p>
                          </div>

                          {order.order_instructions && (
                            <div className="sm:col-span-2 lg:col-span-3 pt-2 border-t border-mb-border/70">
                              <p className="text-xs font-medium text-mb-muted">
                                Customer Instructions
                              </p>
                              <p className="text-xs sm:text-sm font-medium text-mb-charcoal mt-0.5">
                                {order.order_instructions}
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Submitted UPI Payment Details */}
                        {order.latestPayment ? (
                          <div className="space-y-3 pb-4 border-b border-mb-border">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-heading font-bold uppercase tracking-wider text-mb-green">
                                <QrCode className="h-4 w-4" />
                                Submitted UPI Payment Details
                              </span>
                              <Badge
                                variant={
                                  order.latestPayment.verification_status ===
                                  "VERIFIED"
                                    ? "leaf"
                                    : "neutral"
                                }
                              >
                                {order.latestPayment.verification_status}
                              </Badge>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                              <div className="space-y-0.5">
                                <p className="text-xs font-medium text-mb-muted">
                                  UTR / Transaction ID
                                </p>
                                <div className="flex items-center gap-1.5">
                                  <p className="font-mono font-bold text-mb-forest break-all">
                                    {order.latestPayment.utr_number}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleCopyUtr(
                                        order.id,
                                        order.latestPayment!.utr_number
                                      )
                                    }
                                    aria-label="Copy UTR"
                                    className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-mb-cream border border-mb-border text-mb-forest hover:bg-mb-tint cursor-pointer shrink-0"
                                  >
                                    {copiedUtrOrderId === order.id ? (
                                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                  </button>
                                </div>
                              </div>
                              <div className="space-y-0.5">
                                <p className="text-xs font-medium text-mb-muted">
                                  Amount Paid
                                </p>
                                <p className="font-heading font-bold text-mb-forest">
                                  ₹{order.latestPayment.amount}
                                </p>
                              </div>
                              <div className="space-y-0.5">
                                <p className="text-xs font-medium text-mb-muted">
                                  Submitted At
                                </p>
                                <p className="text-xs sm:text-sm font-medium text-mb-charcoal">
                                  {new Date(
                                    order.latestPayment.payment_timestamp
                                  ).toLocaleString("en-IN", {
                                    dateStyle: "medium",
                                    timeStyle: "short",
                                  })}
                                </p>
                              </div>
                              <div className="space-y-0.5">
                                <p className="text-xs font-medium text-mb-muted">
                                  Screenshot
                                </p>
                                {order.screenshotSignedUrl ? (
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewScreenshot({
                                          orderNumber: order.order_number,
                                          url: order.screenshotSignedUrl!,
                                        })
                                      }
                                      className="inline-flex items-center gap-1 text-xs font-heading font-bold text-mb-forest underline cursor-pointer"
                                    >
                                      <ImageIcon className="h-3.5 w-3.5" />
                                      Preview
                                    </button>
                                    <a
                                      href={order.screenshotSignedUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-xs font-heading font-semibold text-mb-green hover:underline"
                                    >
                                      Open
                                      <ExternalLink className="h-3 w-3" />
                                    </a>
                                  </div>
                                ) : (
                                  <p className="text-xs sm:text-sm text-mb-muted">
                                    Not uploaded
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-mb-muted pb-4 border-b border-mb-border">
                            Customer has not submitted UPI payment details yet.
                          </p>
                        )}

                        {/* Order Items */}
                        <div className="space-y-1.5">
                          <p className="inline-flex items-center gap-1.5 text-xs font-heading font-bold uppercase tracking-wider text-mb-green">
                            <Package className="h-3.5 w-3.5" />
                            Items ({order.items.length})
                          </p>
                          <div className="rounded-xl border border-mb-border divide-y divide-mb-border text-sm">
                            {order.items.map((item) => (
                              <div
                                key={item.id}
                                className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                              >
                                <span className="text-mb-charcoal">
                                  <strong>{item.product_name}</strong>
                                  {item.product_variant
                                    ? ` (${item.product_variant})`
                                    : ""}{" "}
                                  &times; {item.quantity}
                                </span>
                                <span className="font-heading font-bold text-mb-forest">
                                  ₹{item.item_total}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {order.rejection_reason && (
                          <p className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">
                            <strong>Rejection reason:</strong>{" "}
                            {order.rejection_reason}
                          </p>
                        )}

                        {/* Fulfillment Stage Pipeline (Approved -> Preparing -> Out for Delivery -> Delivered) */}
                        {[
                          "APPROVED",
                          "PREPARING",
                          "READY_FOR_PICKUP",
                          "OUT_FOR_DELIVERY",
                          "DELIVERED",
                        ].includes(order.order_status) && (
                          <div className="pt-3 border-t border-mb-border space-y-2.5">
                            <p className="text-xs font-heading font-bold uppercase tracking-wider text-mb-green">
                              Order Fulfillment Progress
                            </p>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {(
                                [
                                  {
                                    status: "APPROVED",
                                    label: "Approved",
                                    actionLabel: "Approved",
                                  },
                                  {
                                    status: "PREPARING",
                                    label: "Preparing",
                                    actionLabel: "Mark Preparing",
                                  },
                                  {
                                    status:
                                      order.order_type === "pickup"
                                        ? "READY_FOR_PICKUP"
                                        : "OUT_FOR_DELIVERY",
                                    label:
                                      order.order_type === "pickup"
                                        ? "Ready for Pickup"
                                        : "Out for Delivery",
                                    actionLabel:
                                      order.order_type === "pickup"
                                        ? "Mark Ready for Pickup"
                                        : "Mark Out for Delivery",
                                  },
                                  {
                                    status: "DELIVERED",
                                    label: "Delivered",
                                    actionLabel: "Mark Delivered",
                                  },
                                ] as const
                              ).map((stage, idx) => {
                                const stageOrder = [
                                  "APPROVED",
                                  "PREPARING",
                                  order.order_type === "pickup"
                                    ? "READY_FOR_PICKUP"
                                    : "OUT_FOR_DELIVERY",
                                  "DELIVERED",
                                ];
                                const currentIdx = stageOrder.indexOf(
                                  order.order_status
                                );
                                const isDone = currentIdx >= idx;
                                const isNext =
                                  order.nextStage?.status === stage.status;

                                if (isNext) {
                                  return (
                                    <Button
                                      key={stage.status}
                                      type="button"
                                      variant="primary"
                                      size="sm"
                                      disabled={isBusy}
                                      onClick={() =>
                                        void handleAdvanceStage(
                                          order.id,
                                          stage.status
                                        )
                                      }
                                      className="w-full"
                                    >
                                      {isBusy ? (
                                        <>
                                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                          Updating...
                                        </>
                                      ) : (
                                        stage.actionLabel
                                      )}
                                    </Button>
                                  );
                                }

                                return (
                                  <div
                                    key={stage.status}
                                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-heading font-semibold ${
                                      isDone
                                        ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                                        : "bg-mb-cream/50 border-mb-border text-mb-muted"
                                    }`}
                                  >
                                    {isDone && (
                                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                                    )}
                                    <span>{stage.label}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Payment Verification Controls */}
                        {(canConfirmPayment || canRejectOnly) && (
                          <div className="pt-3 border-t border-mb-border space-y-3">
                            <div className="flex flex-col sm:flex-row gap-2.5">
                              {canConfirmPayment && (
                                <Button
                                  type="button"
                                  variant="primary"
                                  size="md"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handlePaymentDecision(
                                      order.id,
                                      "APPROVE"
                                    )
                                  }
                                  className="sm:flex-1"
                                >
                                  {isBusy ? (
                                    <>
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                      Confirming...
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle2 className="h-4 w-4" />
                                      Confirm Payment &amp; Approve Order
                                    </>
                                  )}
                                </Button>
                              )}

                              {(canConfirmPayment || canRejectOnly) && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="md"
                                  disabled={isBusy}
                                  onClick={() =>
                                    setRejectingOrderId(
                                      isRejectOpen ? null : order.id
                                    )
                                  }
                                  className="!border-red-300 !text-red-700 hover:!bg-red-50"
                                >
                                  <XCircle className="h-4 w-4" />
                                  {isRejectOpen
                                    ? "Cancel Rejection"
                                    : "Reject Payment"}
                                </Button>
                              )}
                            </div>

                            {isRejectOpen && (
                              <div className="rounded-xl bg-red-50/70 border border-red-200 p-3.5 space-y-2.5">
                                <label
                                  htmlFor={`reject-${order.id}`}
                                  className="block text-xs font-heading font-bold text-red-900"
                                >
                                  Rejection Reason (Optional)
                                </label>
                                <textarea
                                  id={`reject-${order.id}`}
                                  rows={2}
                                  value={rejectionReasons[order.id] ?? ""}
                                  onChange={(e) =>
                                    setRejectionReasons((prev) => ({
                                      ...prev,
                                      [order.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="e.g., UTR not found in UPI statement, or amount mismatch..."
                                  className="w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-red-400"
                                />
                                <Button
                                  type="button"
                                  variant="primary"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handlePaymentDecision(
                                      order.id,
                                      "REJECT"
                                    )
                                  }
                                  className="!bg-red-700 hover:!bg-red-800 !border-red-700 text-white"
                                >
                                  {isBusy
                                    ? "Rejecting..."
                                    : "Confirm Rejection"}
                                </Button>
                              </div>
                            )}
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Payment Screenshot Preview Modal */}
      {previewScreenshot && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewScreenshot(null)}
        >
          <div
            className="bg-mb-white rounded-2xl border border-mb-border max-w-lg w-full p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-sm font-bold text-mb-forest">
                Payment Screenshot — {previewScreenshot.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewScreenshot(null)}
                className="h-8 w-8 rounded-full hover:bg-mb-cream flex items-center justify-center text-mb-charcoal cursor-pointer"
                aria-label="Close preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="rounded-xl overflow-hidden border border-mb-border bg-mb-cream/40 max-h-[70vh] flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewScreenshot.url}
                alt={`Payment screenshot for ${previewScreenshot.orderNumber}`}
                className="max-h-[68vh] w-auto object-contain"
              />
            </div>
            <div className="flex justify-end">
              <a
                href={previewScreenshot.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-mb-forest underline"
              >
                Open Full Image
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      <footer className="border-t border-mb-border bg-mb-white py-4 text-center text-xs text-mb-muted">
        MuscleBuddy Secured Admin Portal &bull; Internal Operations Only
      </footer>
    </div>
  );
}
