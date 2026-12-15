import type { User } from "@supabase/supabase-js";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabaseClient";

export interface CustomerProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt: string;
}

export interface SavedDeliveryDetails {
  address: string;
  landmark: string;
}

export interface SignUpPayload {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

export interface SignInPayload {
  email: string;
  password: string;
}

interface LocalStoredUser extends CustomerProfile {
  password: string;
}

const SAVED_ADDRESS_KEY = "musclebuddy_saved_address_v1";
const LOCAL_USERS_KEY = "musclebuddy_local_users_v1";
const LOCAL_SESSION_KEY = "musclebuddy_local_session_v1";

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function loadLocalUsers(): LocalStoredUser[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LocalStoredUser[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalUsers(users: LocalStoredUser[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalSession(): CustomerProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CustomerProfile;
  } catch {
    return null;
  }
}

function saveLocalSession(profile: CustomerProfile | null): void {
  if (typeof window === "undefined") return;
  try {
    if (profile) {
      window.localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(profile));
    } else {
      window.localStorage.removeItem(LOCAL_SESSION_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function mapSupabaseError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password. Please try again.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please verify your email address using the link sent to your inbox before logging in.";
  }
  if (lower.includes("user already registered")) {
    return "An account with this email already exists. Please log in instead.";
  }
  if (lower.includes("rate limit")) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  return message;
}

export async function signUpWithEmail(payload: SignUpPayload): Promise<{
  ok: boolean;
  needsEmailVerification?: boolean;
  user?: User | null;
  localProfile?: CustomerProfile | null;
  error?: string;
}> {
  const fullName = payload.fullName.trim();
  const email = payload.email.trim().toLowerCase();
  const phone = normalizePhone(payload.phone);

  if (fullName.length < 2) {
    return { ok: false, error: "Please enter your full name." };
  }
  if (!isValidEmail(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (phone.length !== 10) {
    return { ok: false, error: "Please enter a valid 10-digit mobile number." };
  }
  if (payload.password.length < 6) {
    return { ok: false, error: "Password must be at least 6 characters long." };
  }
  if (payload.password !== payload.confirmPassword) {
    return { ok: false, error: "Passwords do not match." };
  }

  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured) {
    const existing = loadLocalUsers();
    if (existing.some((u) => u.email.toLowerCase() === email)) {
      return {
        ok: false,
        error: "An account with this email already exists. Please log in instead.",
      };
    }
    const newUser: LocalStoredUser = {
      id: `local-${Date.now()}`,
      fullName,
      email,
      phone,
      password: payload.password,
      createdAt: new Date().toISOString(),
    };
    saveLocalUsers([...existing, newUser]);
    const sessionProfile: CustomerProfile = {
      id: newUser.id,
      fullName: newUser.fullName,
      email: newUser.email,
      phone: newUser.phone,
      createdAt: newUser.createdAt,
    };
    saveLocalSession(sessionProfile);
    return {
      ok: true,
      localProfile: sessionProfile,
      needsEmailVerification: false,
    };
  }

  const emailRedirectTo =
    typeof window !== "undefined"
      ? `${window.location.origin}/account`
      : undefined;

  const { data, error } = await supabase.auth.signUp({
    email,
    password: payload.password,
    options: {
      emailRedirectTo,
      data: {
        full_name: fullName,
        phone,
      },
    },
  });

  if (error) {
    return { ok: false, error: mapSupabaseError(error.message) };
  }

  if (data.user && data.session) {
    await supabase.from("profiles").upsert(
      {
        id: data.user.id,
        full_name: fullName,
        email,
        phone,
      },
      { onConflict: "id" }
    );
  }

  return {
    ok: true,
    user: data.user,
    needsEmailVerification: !data.session,
  };
}

export async function signInWithEmail(payload: SignInPayload): Promise<{
  ok: boolean;
  user?: User | null;
  localProfile?: CustomerProfile | null;
  error?: string;
}> {
  const email = payload.email.trim().toLowerCase();
  if (!isValidEmail(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (!payload.password) {
    return { ok: false, error: "Please enter your password." };
  }

  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured) {
    const users = loadLocalUsers();
    const match = users.find(
      (u) => u.email.toLowerCase() === email && u.password === payload.password
    );
    if (!match) {
      return { ok: false, error: "Incorrect email or password. Please try again." };
    }
    const sessionProfile: CustomerProfile = {
      id: match.id,
      fullName: match.fullName,
      email: match.email,
      phone: match.phone,
      createdAt: match.createdAt,
    };
    saveLocalSession(sessionProfile);
    return { ok: true, localProfile: sessionProfile };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: payload.password,
  });

  if (error) {
    return { ok: false, error: mapSupabaseError(error.message) };
  }

  return { ok: true, user: data.user };
}

export async function signInWithGoogleOAuth(): Promise<{
  ok: boolean;
  error?: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured) {
    return {
      ok: false,
      error: "Google login requires Supabase OAuth configuration in .env.local.",
    };
  }

  const redirectTo =
    typeof window !== "undefined"
      ? `${window.location.origin}/account`
      : undefined;

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });

  if (error) {
    return { ok: false, error: mapSupabaseError(error.message) };
  }
  return { ok: true };
}

export async function requestPasswordResetEmail(email: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  const trimmed = email.trim().toLowerCase();
  if (!isValidEmail(trimmed)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured) {
    const users = loadLocalUsers();
    const exists = users.some((u) => u.email.toLowerCase() === trimmed);
    if (!exists) {
      return { ok: false, error: "No local account found with that email." };
    }
    return { ok: true };
  }

  const redirectTo =
    typeof window !== "undefined"
      ? `${window.location.origin}/auth/reset-password`
      : undefined;

  const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
    redirectTo,
  });

  if (error) {
    return { ok: false, error: mapSupabaseError(error.message) };
  }
  return { ok: true };
}

export async function updateUserPassword(newPassword: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (newPassword.length < 6) {
    return { ok: false, error: "Password must be at least 6 characters long." };
  }

  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured) {
    return { ok: true };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { ok: false, error: mapSupabaseError(error.message) };
  }
  return { ok: true };
}

export async function signOutUser(): Promise<void> {
  saveLocalSession(null);
  const supabase = getSupabaseClient();
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function fetchUserProfile(
  authUser: User
): Promise<CustomerProfile> {
  const fallbackProfile: CustomerProfile = {
    id: authUser.id,
    fullName:
      (authUser.user_metadata?.full_name as string | undefined) ??
      authUser.email?.split("@")[0] ??
      "MuscleBuddy Customer",
    email: authUser.email ?? "",
    phone: (authUser.user_metadata?.phone as string | undefined) ?? "",
    createdAt: authUser.created_at,
  };

  const supabase = getSupabaseClient();
  if (!supabase) return fallbackProfile;

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, phone, created_at")
    .eq("id", authUser.id)
    .maybeSingle();

  if (error || !data) {
    return fallbackProfile;
  }

  return {
    id: data.id,
    fullName: data.full_name || fallbackProfile.fullName,
    email: data.email || fallbackProfile.email,
    phone: data.phone || fallbackProfile.phone,
    createdAt: data.created_at || fallbackProfile.createdAt,
  };
}

export async function updateCustomerProfile(
  userId: string,
  email: string,
  updates: { fullName: string; phone: string }
): Promise<{ ok: boolean; profile?: CustomerProfile; error?: string }> {
  const fullName = updates.fullName.trim();
  const phone = normalizePhone(updates.phone);

  if (fullName.length < 2) {
    return { ok: false, error: "Please enter a valid full name." };
  }
  if (phone.length > 0 && phone.length !== 10) {
    return { ok: false, error: "Please enter a valid 10-digit mobile number." };
  }

  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured) {
    const users = loadLocalUsers();
    let updatedProfile: CustomerProfile | undefined;
    const nextUsers = users.map((u) => {
      if (u.id === userId) {
        const next = { ...u, fullName, phone };
        updatedProfile = {
          id: next.id,
          fullName: next.fullName,
          email: next.email,
          phone: next.phone,
          createdAt: next.createdAt,
        };
        return next;
      }
      return u;
    });
    saveLocalUsers(nextUsers);
    if (updatedProfile) {
      saveLocalSession(updatedProfile);
    }
    return { ok: true, profile: updatedProfile };
  }

  const { error: authError } = await supabase.auth.updateUser({
    data: { full_name: fullName, phone },
  });
  if (authError) {
    return { ok: false, error: mapSupabaseError(authError.message) };
  }

  const { data, error: dbError } = await supabase
    .from("profiles")
    .upsert(
      {
        id: userId,
        full_name: fullName,
        email,
        phone,
      },
      { onConflict: "id" }
    )
    .select("id, full_name, email, phone, created_at")
    .single();

  if (dbError) {
    return { ok: false, error: mapSupabaseError(dbError.message) };
  }

  return {
    ok: true,
    profile: {
      id: data.id,
      fullName: data.full_name,
      email: data.email,
      phone: data.phone,
      createdAt: data.created_at,
    },
  };
}

export function loadSavedDeliveryDetails(
  userId?: string
): SavedDeliveryDetails {
  if (typeof window === "undefined") return { address: "", landmark: "" };
  try {
    const key = userId ? `${SAVED_ADDRESS_KEY}_${userId}` : SAVED_ADDRESS_KEY;
    const raw = window.localStorage.getItem(key);
    if (!raw) return { address: "", landmark: "" };
    const parsed = JSON.parse(raw) as SavedDeliveryDetails;
    return {
      address: parsed.address ?? "",
      landmark: parsed.landmark ?? "",
    };
  } catch {
    return { address: "", landmark: "" };
  }
}

export function saveDeliveryDetailsLocally(
  details: SavedDeliveryDetails,
  userId?: string
): void {
  if (typeof window === "undefined") return;
  try {
    const key = userId ? `${SAVED_ADDRESS_KEY}_${userId}` : SAVED_ADDRESS_KEY;
    window.localStorage.setItem(key, JSON.stringify(details));
  } catch {
    // Ignore storage quota errors
  }
}
