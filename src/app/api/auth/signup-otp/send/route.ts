import { NextResponse } from "next/server";
import { verifySameOriginRequest } from "@/lib/adminAuth";
import { sendCustomerSignupOtpEmail } from "@/lib/emailService";
import {
  checkSignupOtpRateLimit,
  createSignupOtpChallenge,
  SIGNUP_OTP_COOKIE,
} from "@/lib/signupOtp";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin requests are not allowed." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const clientKey =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "signup-send";
  if (!checkSignupOtpRateLimit(clientKey)) {
    return NextResponse.json(
      { error: "Too many OTP requests. Please wait a moment and try again." },
      { status: 429, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const body = (await request.json()) as {
      fullName?: string;
      email?: string;
      phone?: string;
      password?: string;
      confirmPassword?: string;
    };

    const fullName = body.fullName?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const phone = normalizePhone(body.phone ?? "");
    const password = body.password ?? "";
    const confirmPassword = body.confirmPassword ?? "";

    if (fullName.length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name (at least 2 characters)." },
        { status: 400 }
      );
    }

    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (phone.length !== 10 || !/^[6-9]\d{9}$/.test(phone)) {
      return NextResponse.json(
        {
          error:
            "A valid 10-digit Indian mobile number is required to create your profile.",
        },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { error: "Passwords do not match." },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: "Server database is not configured." },
        { status: 503 }
      );
    }

    // Check if an account with this email already exists in profiles
    const { data: existingProfile } = await admin
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existingProfile) {
      return NextResponse.json(
        {
          error:
            "An account with this email already exists. Please log in instead.",
        },
        { status: 409 }
      );
    }

    const { otp, signedChallengeCookie, expiresInSeconds } =
      createSignupOtpChallenge({
        fullName,
        email,
        phone,
      });

    const emailResult = await sendCustomerSignupOtpEmail({
      recipientEmail: email,
      fullName,
      phone,
      otp,
      expiresInMinutes: Math.round(expiresInSeconds / 60),
    });

    if (!emailResult.sent) {
      return NextResponse.json(
        {
          error:
            emailResult.error ??
            "Could not send OTP to your email. Please try again.",
        },
        { status: 502 }
      );
    }

    const response = NextResponse.json(
      {
        ok: true,
        email,
        phone,
        expiresInSeconds,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );

    response.cookies.set({
      name: SIGNUP_OTP_COOKIE,
      value: signedChallengeCookie,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: expiresInSeconds,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Invalid signup request." },
      { status: 400 }
    );
  }
}
