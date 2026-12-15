import { NextResponse } from "next/server";
import {
  ADMIN_OTP_COOKIE,
  checkAdminRateLimit,
  createAdminOtpChallenge,
  getAdminLoginEmail,
  getAdminLoginPassword,
  maskEmailAddress,
  verifyAdminCredentials,
  verifySameOriginRequest,
} from "@/lib/adminAuth";
import { sendAdminLoginOtpEmail } from "@/lib/emailService";

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin login requests are not allowed." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const clientKey =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "admin-login";
  if (!checkAdminRateLimit(`login:${clientKey}`)) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a minute." },
      { status: 429, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (!getAdminLoginPassword()) {
    return NextResponse.json(
      {
        error:
          "ADMIN_LOGIN_PASSWORD is not configured on the server. Add it to .env.local.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };
    const email = body.email?.trim() ?? "";
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Admin email and password are required." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (!verifyAdminCredentials(email, password)) {
      return NextResponse.json(
        { error: "Invalid admin email or password." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    const adminRecipient = getAdminLoginEmail();
    const { otp, signedChallengeCookie, expiresInSeconds } =
      createAdminOtpChallenge(adminRecipient);

    const emailResult = await sendAdminLoginOtpEmail({
      recipientEmail: adminRecipient,
      otp,
      expiresInMinutes: Math.round(expiresInSeconds / 60),
    });

    if (!emailResult.sent) {
      return NextResponse.json(
        {
          error:
            emailResult.error ??
            "Could not send OTP verification email. Check Gmail SMTP settings.",
        },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    const response = NextResponse.json(
      {
        ok: true,
        otpRequired: true,
        maskedEmail: maskEmailAddress(adminRecipient),
        expiresInSeconds,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );

    response.cookies.set({
      name: ADMIN_OTP_COOKIE,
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
      { error: "Invalid login request." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
}
