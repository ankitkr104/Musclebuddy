"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  UserPlus,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { type AuthModalMode, useAuth } from "@/context/AuthContext";

export function AuthModal() {
  const { isAuthModalOpen, authModalMode } = useAuth();

  if (!isAuthModalOpen) return null;

  return <AuthModalContent key={authModalMode} initialMode={authModalMode} />;
}

function AuthModalContent({ initialMode }: { initialMode: AuthModalMode }) {
  const {
    isConfigured,
    closeAuthModal,
    signUp,
    signIn,
    signInWithGoogle,
    requestPasswordReset,
  } = useAuth();

  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [signupOtpStep, setSignupOtpStep] = useState(false);
  const [signupOtpCode, setSignupOtpCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAuthModal();
    };
    document.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [closeAuthModal]);

  const switchMode = (nextMode: AuthModalMode) => {
    setMode(nextMode);
    setSignupOtpStep(false);
    setSignupOtpCode("");
    setError(null);
    setSuccessMessage(null);
  };

  const sendSignupOtp = async () => {
    const res = await fetch("/api/auth/signup-otp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        email,
        phone,
        password,
        confirmPassword,
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      email?: string;
      phone?: string;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      setError(data.error ?? "Unable to send verification OTP.");
      return;
    }
    setSignupOtpCode("");
    setSignupOtpStep(true);
    setSuccessMessage(
      `6-digit OTP sent to ${data.email ?? email}. Enter it below to verify your profile and phone (${data.phone ?? phone}).`
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      if (mode === "signup") {
        if (!isConfigured) {
          const res = await signUp({
            fullName,
            email,
            phone,
            password,
            confirmPassword,
          });
          if (!res.ok) {
            setError(res.error ?? "Unable to create account.");
          }
          return;
        }

        if (!signupOtpStep) {
          await sendSignupOtp();
          return;
        }

        const verifyRes = await fetch("/api/auth/signup-otp/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            otp: signupOtpCode.trim(),
            password,
          }),
        });
        const verifyData = (await verifyRes.json()) as {
          ok?: boolean;
          email?: string;
          error?: string;
        };

        if (!verifyRes.ok || !verifyData.ok) {
          setError(verifyData.error ?? "Invalid or expired OTP.");
          return;
        }

        const loginRes = await signIn({
          email: verifyData.email ?? email,
          password,
        });
        if (!loginRes.ok) {
          setSignupOtpStep(false);
          setMode("signin");
          setSuccessMessage(
            "Profile verified and created! Please log in with your password."
          );
        }
      } else if (mode === "signin") {
        const res = await signIn({ email, password });
        if (!res.ok) {
          setError(res.error ?? "Unable to log in.");
        }
      } else {
        const res = await requestPasswordReset(email);
        if (!res.ok) {
          setError(res.error ?? "Unable to send reset email.");
        } else {
          setSuccessMessage(
            "Password reset link sent! Check your email inbox to set a new password."
          );
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setIsSubmitting(true);
    const res = await signInWithGoogle();
    if (!res.ok) {
      setError(res.error ?? "Google login failed.");
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-mb-charcoal/60 backdrop-blur-xs"
      onClick={closeAuthModal}
    >
      <div
        className="relative w-full max-w-md max-h-[92vh] overflow-y-auto bg-mb-white rounded-3xl border border-mb-border shadow-2xl p-6 sm:p-7 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close account dialog"
          className="absolute top-4 right-4 h-9 w-9 rounded-full bg-mb-cream border border-mb-border text-mb-forest hover:bg-mb-tint flex items-center justify-center cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="space-y-2">
          <BrandLogo variant="dark" size="sm" href="" />
          <h2
            id="auth-modal-title"
            className="font-heading text-2xl font-bold text-mb-forest pt-1"
          >
            {mode === "signup"
              ? "Create Your Account"
              : mode === "signin"
              ? "Welcome Back"
              : "Reset Password"}
          </h2>
          <p className="text-xs sm:text-sm text-mb-muted leading-relaxed">
            {mode === "forgot"
              ? "Enter your registered email and we will send you a password reset link."
              : "Save your profile details for faster WhatsApp checkout."}
          </p>
        </div>

        {/* Mode Switcher */}
        {mode !== "forgot" && (
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-mb-cream border border-mb-border">
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className={`h-9 rounded-lg text-xs font-heading font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === "signin"
                  ? "bg-mb-forest text-mb-white shadow-xs"
                  : "text-mb-charcoal hover:text-mb-forest"
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              Login
            </button>
            <button
              type="button"
              onClick={() => switchMode("signup")}
              className={`h-9 rounded-lg text-xs font-heading font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === "signup"
                  ? "bg-mb-forest text-mb-white shadow-xs"
                  : "text-mb-charcoal hover:text-mb-forest"
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Create Account
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 flex items-center gap-2 text-xs text-red-900"
          >
            <AlertCircle className="h-4 w-4 text-red-700 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="rounded-xl bg-mb-tint border border-mb-leaf/40 px-3.5 py-2.5 flex items-start gap-2 text-xs text-mb-forest"
          >
            <CheckCircle2 className="h-4 w-4 text-mb-green shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "signup" && signupOtpStep ? (
            <>
              <div>
                <label
                  htmlFor="auth-signup-otp"
                  className="block text-xs font-semibold text-mb-charcoal mb-1"
                >
                  6-Digit Verification OTP <span className="text-red-600">*</span>
                </label>
                <input
                  id="auth-signup-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={signupOtpCode}
                  onChange={(e) =>
                    setSignupOtpCode(
                      e.target.value.replace(/\D/g, "").slice(0, 6)
                    )
                  }
                  placeholder="000000"
                  className="w-full h-12 px-3.5 rounded-xl bg-mb-white border border-mb-border text-center font-mono text-xl font-bold tracking-[0.35em] text-mb-forest focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={isSubmitting || signupOtpCode.length !== 6}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying OTP...
                  </>
                ) : (
                  "Verify OTP & Create Profile"
                )}
              </Button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setSignupOtpStep(false);
                    setSignupOtpCode("");
                    setError(null);
                    setSuccessMessage(null);
                  }}
                  className="text-mb-muted hover:text-mb-forest underline cursor-pointer"
                >
                  Edit Details
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setError(null);
                    setSuccessMessage(null);
                    setIsSubmitting(true);
                    void sendSignupOtp().finally(() => setIsSubmitting(false));
                  }}
                  className="font-semibold text-mb-green hover:text-mb-forest underline cursor-pointer"
                >
                  Resend OTP
                </button>
              </div>
            </>
          ) : (
            <>
          {mode === "signup" && (
            <div>
              <label
                htmlFor="auth-fullname"
                className="block text-xs font-semibold text-mb-charcoal mb-1"
              >
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                id="auth-fullname"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Ankit Kumar"
                className="w-full h-11 px-3.5 rounded-xl bg-mb-white border border-mb-border text-sm focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-semibold text-mb-charcoal mb-1"
            >
              Email Address <span className="text-red-600">*</span>
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 px-3.5 rounded-xl bg-mb-white border border-mb-border text-sm focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
            />
          </div>

          {mode === "signup" && (
            <div>
              <label
                htmlFor="auth-phone"
                className="block text-xs font-semibold text-mb-charcoal mb-1"
              >
                Mobile Number <span className="text-red-600">*</span>
              </label>
              <input
                id="auth-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full h-11 px-3.5 rounded-xl bg-mb-white border border-mb-border text-sm focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
              />
            </div>
          )}

          {mode !== "forgot" && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-mb-charcoal"
                >
                  Password <span className="text-red-600">*</span>
                </label>
                {mode === "signin" && (
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="text-xs font-semibold text-mb-green hover:text-mb-forest cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="auth-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full h-11 px-3.5 rounded-xl bg-mb-white border border-mb-border text-sm focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
              />
            </div>
          )}

          {mode === "signup" && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="block text-xs font-semibold text-mb-charcoal mb-1"
              >
                Confirm Password <span className="text-red-600">*</span>
              </label>
              <input
                id="auth-confirm-password"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full h-11 px-3.5 rounded-xl bg-mb-white border border-mb-border text-sm focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
              />
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Please wait...
              </>
            ) : mode === "signup" ? (
              "Send Verification OTP"
            ) : mode === "signin" ? (
              "Login"
            ) : (
              <>
                <Mail className="h-4 w-4" />
                Send Reset Link
              </>
            )}
          </Button>
            </>
          )}

          {mode === "forgot" && (
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className="w-full text-center text-xs font-semibold text-mb-green hover:text-mb-forest pt-1 cursor-pointer"
            >
              Back to Login
            </button>
          )}
        </form>

        {mode !== "forgot" && isConfigured && (
          <div className="pt-2 border-t border-mb-border">
            <Button
              type="button"
              variant="outline"
              size="md"
              fullWidth
              disabled={isSubmitting}
              onClick={handleGoogleLogin}
            >
              Continue with Google
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
