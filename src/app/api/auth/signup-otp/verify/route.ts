import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifySameOriginRequest } from "@/lib/adminAuth";
import {
  checkSignupOtpRateLimit,
  SIGNUP_OTP_COOKIE,
  verifySignupOtpChallenge,
} from "@/lib/signupOtp";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin requests are not allowed." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const clientKey =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "signup-verify";
  if (!checkSignupOtpRateLimit(clientKey)) {
    return NextResponse.json(
      { error: "Too many OTP attempts. Please wait a moment." },
      { status: 429, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const body = (await request.json()) as {
      otp?: string;
      password?: string;
    };
    const submittedOtp = body.otp?.trim() ?? "";
    const password = body.password ?? "";

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password is missing or too short." },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const challengeCookie = cookieStore.get(SIGNUP_OTP_COOKIE)?.value ?? "";
    const verification = verifySignupOtpChallenge(challengeCookie, submittedOtp);

    if (!verification.ok) {
      return NextResponse.json(
        { error: verification.error },
        { status: verification.status, headers: { "Cache-Control": "no-store" } }
      );
    }

    const admin = getSupabaseAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: "Server database is not configured." },
        { status: 503 }
      );
    }

    const { data: createdData, error: createError } =
      await admin.auth.admin.createUser({
        email: verification.email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: verification.fullName,
          phone: verification.phone,
        },
      });

    if (createError || !createdData.user) {
      const msg = createError?.message ?? "Could not create your profile.";
      const friendly = msg.toLowerCase().includes("already")
        ? "An account with this email already exists. Please log in instead."
        : msg;
      return NextResponse.json({ error: friendly }, { status: 400 });
    }

    await admin.from("profiles").upsert(
      {
        id: createdData.user.id,
        full_name: verification.fullName,
        email: verification.email,
        phone: verification.phone,
      },
      { onConflict: "id" }
    );

    const response = NextResponse.json(
      {
        ok: true,
        email: verification.email,
        phone: verification.phone,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );

    response.cookies.set({
      name: SIGNUP_OTP_COOKIE,
      value: "",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Invalid OTP verification request." },
      { status: 400 }
    );
  }
}
