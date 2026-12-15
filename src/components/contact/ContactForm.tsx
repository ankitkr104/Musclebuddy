"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // Honeypot
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    if (fullName.trim().length < 2) {
      setErrorMessage("Please enter your full name.");
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (phone.trim() && phone.replace(/\D/g, "").length < 10) {
      setErrorMessage("Please enter a valid 10-digit phone number or leave it blank.");
      return;
    }
    if (subject.trim().length < 3) {
      setErrorMessage("Please enter a subject.");
      return;
    }
    if (message.trim().length < 10) {
      setErrorMessage("Please enter a message (at least 10 characters).");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          subject: subject.trim(),
          message: message.trim(),
          website,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setErrorMessage(
          data.error ?? "Unable to send your message. Please try again."
        );
        return;
      }

      setSuccessMessage(
        data.message ??
          "Thank you for contacting MuscleBuddy! Your message has been sent."
      );
      setFullName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Network error sending your message."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card padding="lg">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <h2 className="font-heading text-xl font-bold text-mb-forest">
            Send Us a Message
          </h2>
          <p className="text-xs text-mb-muted mt-1">
            Messages are sent directly to our support inbox (
            <span className="font-medium">Musclebuddy.in@gmail.com</span>).
          </p>
        </div>

        {/* Honeypot field */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="contact-website">Website</label>
          <input
            id="contact-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="contact-name"
              className="block text-xs font-heading font-semibold text-mb-forest mb-1"
            >
              Full Name *
            </label>
            <input
              id="contact-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className="w-full h-11 rounded-xl border border-mb-border bg-mb-white px-3.5 text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-mb-leaf"
            />
          </div>

          <div>
            <label
              htmlFor="contact-email"
              className="block text-xs font-heading font-semibold text-mb-forest mb-1"
            >
              Email Address *
            </label>
            <input
              id="contact-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 rounded-xl border border-mb-border bg-mb-white px-3.5 text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-mb-leaf"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="contact-phone"
              className="block text-xs font-heading font-semibold text-mb-forest mb-1"
            >
              Phone Number (Optional)
            </label>
            <input
              id="contact-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
              className="w-full h-11 rounded-xl border border-mb-border bg-mb-white px-3.5 text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-mb-leaf"
            />
          </div>

          <div>
            <label
              htmlFor="contact-subject"
              className="block text-xs font-heading font-semibold text-mb-forest mb-1"
            >
              Subject *
            </label>
            <input
              id="contact-subject"
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Order inquiry, menu, or support"
              className="w-full h-11 rounded-xl border border-mb-border bg-mb-white px-3.5 text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-mb-leaf"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="contact-message"
            className="block text-xs font-heading font-semibold text-mb-forest mb-1"
          >
            Message *
          </label>
          <textarea
            id="contact-message"
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your question or order reference here..."
            className="w-full rounded-xl border border-mb-border bg-mb-white px-3.5 py-2.5 text-sm text-mb-charcoal focus:outline-none focus:ring-2 focus:ring-mb-leaf"
          />
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800 font-medium flex items-start gap-2"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900 font-medium flex items-start gap-2"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
            <span>{successMessage}</span>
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
              Sending Message...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Send Message
            </>
          )}
        </Button>
      </form>
    </Card>
  );
}
