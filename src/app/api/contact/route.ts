import { NextResponse } from "next/server";
import { sendContactSupportEmail } from "@/lib/emailService";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Simple in-memory rate limiter per IP/email to prevent spam & duplicate clicks
const recentSubmissions = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_SUBMISSIONS_PER_WINDOW = 3;

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const timestamps = (recentSubmissions.get(key) ?? []).filter(
    (t) => now - t < RATE_WINDOW_MS
  );
  if (timestamps.length >= MAX_SUBMISSIONS_PER_WINDOW) {
    recentSubmissions.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  recentSubmissions.set(key, timestamps);
  return false;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      fullName?: string;
      email?: string;
      phone?: string;
      subject?: string;
      message?: string;
      website?: string; // Honeypot
    };

    // Honeypot check
    if (body.website && body.website.trim().length > 0) {
      return NextResponse.json(
        { error: "Submission rejected." },
        { status: 400 }
      );
    }

    const fullName = body.fullName?.trim() ?? "";
    const email = body.email?.trim() ?? "";
    const phone = body.phone?.trim() ?? "";
    const subject = body.subject?.trim() ?? "";
    const message = body.message?.trim() ?? "";

    if (fullName.length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }
    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (phone && phone.replace(/\D/g, "").length < 10) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit phone number or leave it blank." },
        { status: 400 }
      );
    }
    if (subject.length < 3) {
      return NextResponse.json(
        { error: "Please enter a brief subject." },
        { status: 400 }
      );
    }
    if (message.length < 10) {
      return NextResponse.json(
        { error: "Please enter a message (at least 10 characters)." },
        { status: 400 }
      );
    }

    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";
    if (isRateLimited(`${ip}:${email.toLowerCase()}`)) {
      return NextResponse.json(
        {
          error:
            "Too many messages sent recently. Please wait a few minutes or contact us on WhatsApp.",
        },
        { status: 429 }
      );
    }

    const result = await sendContactSupportEmail({
      fullName,
      email,
      phone: phone || undefined,
      subject,
      message,
    });

    if (!result.sent) {
      return NextResponse.json(
        {
          error:
            result.error ??
            "Could not deliver your message right now. Please contact us via WhatsApp or email directly.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        message:
          "Thank you for contacting MuscleBuddy! Your message has been sent to our team.",
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unexpected error sending your message.",
      },
      { status: 500 }
    );
  }
}
