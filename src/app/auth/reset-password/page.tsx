"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, Lock } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { updateUserPassword } from "@/services/authService";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    const res = await updateUserPassword(password);
    setIsSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? "Unable to update password.");
    } else {
      setDone(true);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-mb-cream">
      <Navbar />

      <main id="main-content" className="flex-1 py-14">
        <div className="mb-container max-w-md">
          <Card padding="lg" className="space-y-5">
            <div className="h-12 w-12 rounded-2xl bg-mb-tint text-mb-forest flex items-center justify-center">
              <Lock className="h-6 w-6 text-mb-green" />
            </div>
            <div>
              <h1 className="font-heading text-2xl font-bold text-mb-forest">
                Set New Password
              </h1>
              <p className="mt-1 text-sm text-mb-muted">
                Enter a new password for your MuscleBuddy account.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 flex items-center gap-2 text-xs text-red-900"
              >
                <AlertCircle className="h-4 w-4 text-red-700 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {done ? (
              <div className="space-y-4">
                <div className="rounded-xl bg-mb-tint border border-mb-leaf/40 px-3.5 py-3 flex items-center gap-2 text-sm text-mb-forest">
                  <CheckCircle2 className="h-4 w-4 text-mb-green shrink-0" />
                  <span>Your password has been updated!</span>
                </div>
                <Link href="/account" className="block">
                  <Button variant="primary" size="lg" fullWidth>
                    Go to My Account
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="new-password"
                    className="block text-xs font-semibold text-mb-charcoal mb-1"
                  >
                    New Password
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full h-11 px-3.5 rounded-xl bg-mb-white border border-mb-border text-sm focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
                  />
                </div>
                <div>
                  <label
                    htmlFor="confirm-new-password"
                    className="block text-xs font-semibold text-mb-charcoal mb-1"
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="confirm-new-password"
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full h-11 px-3.5 rounded-xl bg-mb-white border border-mb-border text-sm focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
                  />
                </div>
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
                      Updating...
                    </>
                  ) : (
                    "Update Password"
                  )}
                </Button>
              </form>
            )}
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}
