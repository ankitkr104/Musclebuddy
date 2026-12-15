import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_OTP_COOKIE,
  ADMIN_SESSION_COOKIE,
  checkAdminRateLimit,
  createAdminSessionToken,
  verifyAdminOtpChallenge,
  verifySameOriginRequest,
} from "@/lib/adminAuth";

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin verification requests are not allowed." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const clientKey =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "admin-otp";
  if (!checkAdminRateLimit(`otp:${clientKey}`)) {
    return NextResponse.json(
      { error: "Too many OTP attempts. Please wait a minute." },
      { status: 429, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const body = (await request.json()) as { otp?: string };
    const submittedOtp = body.otp?.trim() ?? "";

    const cookieStore = await cookies();
    const challengeCookie = cookieStore.get(ADMIN_OTP_COOKIE)?.value ?? "";
    const verification = verifyAdminOtpChallenge(challengeCookie, submittedOtp);

    if (!verification.ok) {
      return NextResponse.json(
        { error: verification.error },
        { status: verification.status, headers: { "Cache-Control": "no-store" } }
      );
    }

    const sessionToken = createAdminSessionToken(verification.email);
    const response = NextResponse.json(
      { ok: true, adminEmail: verification.email },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );

    // Clear one-time OTP challenge cookie
    response.cookies.set({
      name: ADMIN_OTP_COOKIE,
      value: "",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });

    // Set authenticated admin session cookie (12 hours)
    response.cookies.set({
      name: ADMIN_SESSION_COOKIE,
      value: sessionToken,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Invalid OTP verification request." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
}
