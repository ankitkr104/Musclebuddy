import crypto from "node:crypto";
import { checkAdminRateLimit, constantTimeEqual } from "@/lib/adminAuth";

export const SIGNUP_OTP_COOKIE = "mb_signup_otp_challenge";
const OTP_TTL_SECONDS = 60 * 5; // 5 minutes
const MAX_OTP_ATTEMPTS = 5;

interface SignupOtpRecord {
  fullName: string;
  email: string;
  phone: string;
  otpHash: string;
  expiresAt: number;
  attempts: number;
}

const signupOtpChallenges = new Map<string, SignupOtpRecord>();

function getOtpSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    ""
  );
}

export function checkSignupOtpRateLimit(key: string): boolean {
  return checkAdminRateLimit(`signup-otp:${key}`);
}

export function createSignupOtpChallenge(params: {
  fullName: string;
  email: string;
  phone: string;
}): {
  otp: string;
  signedChallengeCookie: string;
  expiresInSeconds: number;
} {
  const secret = getOtpSecret();
  if (!secret) {
    throw new Error("Server OTP secret is not configured.");
  }

  const now = Date.now();
  for (const [id, rec] of signupOtpChallenges.entries()) {
    if (rec.expiresAt <= now) {
      signupOtpChallenges.delete(id);
    }
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const challengeId = crypto.randomBytes(16).toString("hex");
  const otpHash = crypto
    .createHmac("sha256", secret)
    .update(`${challengeId}:${otp}`)
    .digest("hex");

  signupOtpChallenges.set(challengeId, {
    fullName: params.fullName.trim(),
    email: params.email.trim().toLowerCase(),
    phone: params.phone.trim(),
    otpHash,
    expiresAt: now + OTP_TTL_SECONDS * 1000,
    attempts: 0,
  });

  const sig = crypto
    .createHmac("sha256", secret)
    .update(challengeId)
    .digest("base64url");

  return {
    otp,
    signedChallengeCookie: `${challengeId}.${sig}`,
    expiresInSeconds: OTP_TTL_SECONDS,
  };
}

export function verifySignupOtpChallenge(
  signedCookie: string,
  submittedOtp: string
):
  | { ok: true; fullName: string; email: string; phone: string }
  | { ok: false; status: 400 | 401 | 429; error: string } {
  const secret = getOtpSecret();
  if (!secret || !signedCookie || !signedCookie.includes(".")) {
    return {
      ok: false,
      status: 401,
      error: "OTP session expired. Please request a new verification code.",
    };
  }

  const [challengeId, sig] = signedCookie.split(".");
  if (!challengeId || !sig) {
    return { ok: false, status: 401, error: "Invalid OTP challenge." };
  }

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(challengeId)
    .digest("base64url");

  if (!constantTimeEqual(sig, expectedSig)) {
    return { ok: false, status: 401, error: "Invalid OTP challenge." };
  }

  const record = signupOtpChallenges.get(challengeId);
  if (!record || record.expiresAt <= Date.now()) {
    signupOtpChallenges.delete(challengeId);
    return {
      ok: false,
      status: 401,
      error: "OTP has expired. Please request a new code.",
    };
  }

  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    signupOtpChallenges.delete(challengeId);
    return {
      ok: false,
      status: 429,
      error: "Too many wrong OTP attempts. Please request a new code.",
    };
  }

  const cleanOtp = submittedOtp.replace(/\D/g, "");
  if (cleanOtp.length !== 6) {
    return {
      ok: false,
      status: 400,
      error: "Please enter the 6-digit verification code.",
    };
  }

  const submittedHash = crypto
    .createHmac("sha256", secret)
    .update(`${challengeId}:${cleanOtp}`)
    .digest("hex");

  if (!constantTimeEqual(submittedHash, record.otpHash)) {
    record.attempts += 1;
    const remaining = MAX_OTP_ATTEMPTS - record.attempts;
    if (remaining <= 0) {
      signupOtpChallenges.delete(challengeId);
      return {
        ok: false,
        status: 429,
        error: "Too many wrong OTP attempts. Please request a new code.",
      };
    }
    return {
      ok: false,
      status: 401,
      error: `Incorrect OTP. ${remaining} attempt${
        remaining === 1 ? "" : "s"
      } remaining.`,
    };
  }

  signupOtpChallenges.delete(challengeId);
  return {
    ok: true,
    fullName: record.fullName,
    email: record.email,
    phone: record.phone,
  };
}
