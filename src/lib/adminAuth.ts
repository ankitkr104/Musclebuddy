import crypto from "node:crypto";
import { cookies } from "next/headers";

const DEFAULT_ADMIN_EMAIL = "Musclebuddy.in@gmail.com";
export const ADMIN_SESSION_COOKIE = "mb_admin_session";
export const ADMIN_OTP_COOKIE = "mb_admin_otp_challenge";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
const OTP_TTL_SECONDS = 60 * 5; // 5 minutes
const MAX_OTP_ATTEMPTS = 5;

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function getAdminLoginEmail(): string {
  return (
    process.env.ADMIN_LOGIN_EMAIL?.trim() ||
    process.env.MUSCLEBUDDY_ADMIN_EMAIL?.trim() ||
    DEFAULT_ADMIN_EMAIL
  );
}

export function getAdminLoginPassword(): string {
  return process.env.ADMIN_LOGIN_PASSWORD?.trim() ?? "";
}

function getSessionSecret(): string {
  const secret =
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "";
  return secret;
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

export function constantTimeEqual(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

export function verifyAdminCredentials(
  email: string,
  password: string
): boolean {
  const expectedEmail = getAdminLoginEmail().toLowerCase();
  const expectedPassword = getAdminLoginPassword();
  if (!expectedPassword) return false;

  const normalizedInputEmail = email.trim().toLowerCase();
  return (
    constantTimeEqual(normalizedInputEmail, expectedEmail) &&
    constantTimeEqual(password, expectedPassword)
  );
}

export function createAdminSessionToken(email: string): string {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error("Server session secret is not configured.");
  }
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = Buffer.from(
    JSON.stringify({ email: email.trim().toLowerCase(), exp }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string): {
  valid: boolean;
  email?: string;
} {
  const secret = getSessionSecret();
  if (!secret || !token || !token.includes(".")) {
    return { valid: false };
  }

  const [payload, sig] = token.split(".");
  if (!payload || !sig) return { valid: false };

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  if (!constantTimeEqual(sig, expectedSig)) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { email?: string; exp?: number };
    if (
      !parsed.email ||
      !parsed.exp ||
      parsed.exp <= Math.floor(Date.now() / 1000)
    ) {
      return { valid: false };
    }
    if (
      !constantTimeEqual(
        parsed.email.toLowerCase(),
        getAdminLoginEmail().toLowerCase()
      )
    ) {
      return { valid: false };
    }
    return { valid: true, email: parsed.email };
  } catch {
    return { valid: false };
  }
}

export type AdminAuthResult =
  | { ok: true; user: { id: string; email: string } }
  | { ok: false; status: 401 | 403; error: string };

export async function requireAdminUser(): Promise<AdminAuthResult> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value ?? "";
  const verified = verifyAdminSessionToken(token);

  if (!verified.valid || !verified.email) {
    return {
      ok: false,
      status: 401,
      error: "Admin sign-in required.",
    };
  }

  return {
    ok: true,
    user: { id: `admin:${verified.email}`, email: verified.email },
  };
}

interface OtpChallengeRecord {
  email: string;
  otpHash: string;
  expiresAt: number;
  attempts: number;
}

const otpChallenges = new Map<string, OtpChallengeRecord>();

export function maskEmailAddress(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export function createAdminOtpChallenge(email: string): {
  otp: string;
  signedChallengeCookie: string;
  expiresInSeconds: number;
} {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error("Server session secret is not configured.");
  }

  // Prune expired challenges
  const now = Date.now();
  for (const [id, record] of otpChallenges.entries()) {
    if (record.expiresAt <= now) {
      otpChallenges.delete(id);
    }
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const challengeId = crypto.randomBytes(16).toString("hex");
  const normalizedEmail = email.trim().toLowerCase();
  const otpHash = crypto
    .createHmac("sha256", secret)
    .update(`${challengeId}:${otp}`)
    .digest("hex");

  otpChallenges.set(challengeId, {
    email: normalizedEmail,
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

export function verifyAdminOtpChallenge(
  signedCookie: string,
  submittedOtp: string
):
  | { ok: true; email: string }
  | { ok: false; status: 400 | 401 | 429; error: string } {
  const secret = getSessionSecret();
  if (!secret || !signedCookie || !signedCookie.includes(".")) {
    return {
      ok: false,
      status: 401,
      error: "OTP session expired. Please sign in again with your password.",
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

  const record = otpChallenges.get(challengeId);
  if (!record || record.expiresAt <= Date.now()) {
    otpChallenges.delete(challengeId);
    return {
      ok: false,
      status: 401,
      error: "OTP has expired. Please request a new code.",
    };
  }

  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    otpChallenges.delete(challengeId);
    return {
      ok: false,
      status: 429,
      error: "Too many wrong OTP attempts. Please sign in again.",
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
      otpChallenges.delete(challengeId);
      return {
        ok: false,
        status: 429,
        error: "Too many wrong OTP attempts. Please sign in again.",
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

  otpChallenges.delete(challengeId);
  return { ok: true, email: record.email };
}

/**
 * Verifies same-origin Origin/Referer headers on state-changing admin POST requests
 * to protect against cross-site request forgery (CSRF).
 */
export function verifySameOriginRequest(request: Request): boolean {
  const requestHost =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!requestHost) return false;

  const originHeader = request.headers.get("origin");
  if (originHeader) {
    try {
      return (
        new URL(originHeader).host.toLowerCase() === requestHost.toLowerCase()
      );
    } catch {
      return false;
    }
  }

  const refererHeader = request.headers.get("referer");
  if (refererHeader) {
    try {
      return (
        new URL(refererHeader).host.toLowerCase() === requestHost.toLowerCase()
      );
    } catch {
      return false;
    }
  }

  return false;
}

const adminActionTimestamps = new Map<string, number[]>();

/**
 * Sliding-window rate limiter for admin mutation routes (30 requests / 60s).
 */
export function checkAdminRateLimit(key: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 30;
  const existing = (adminActionTimestamps.get(key) ?? []).filter(
    (ts) => now - ts < windowMs
  );

  if (existing.length >= maxRequests) {
    adminActionTimestamps.set(key, existing);
    return false;
  }

  existing.push(now);
  adminActionTimestamps.set(key, existing);
  return true;
}
