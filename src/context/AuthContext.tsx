"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import type { User } from "@supabase/supabase-js";
import {
  getSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabaseClient";
import {
  type CustomerProfile,
  type SavedDeliveryDetails,
  type SignInPayload,
  type SignUpPayload,
  fetchUserProfile,
  loadLocalSession,
  loadSavedDeliveryDetails,
  requestPasswordResetEmail,
  saveDeliveryDetailsLocally,
  signInWithEmail,
  signInWithGoogleOAuth,
  signOutUser,
  signUpWithEmail,
  updateCustomerProfile,
} from "@/services/authService";

export type AuthModalMode = "signup" | "signin" | "forgot";

interface AuthContextValue {
  authUser: User | null;
  profile: CustomerProfile | null;
  savedDelivery: SavedDeliveryDetails;
  isLoading: boolean;
  isConfigured: boolean;
  isAuthModalOpen: boolean;
  authModalMode: AuthModalMode;
  openAuthModal: (mode?: AuthModalMode, onSuccess?: () => void) => void;
  closeAuthModal: () => void;
  signUp: (payload: SignUpPayload) => Promise<{
    ok: boolean;
    needsEmailVerification?: boolean;
    error?: string;
  }>;
  signIn: (payload: SignInPayload) => Promise<{ ok: boolean; error?: string }>;
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  requestPasswordReset: (
    email: string
  ) => Promise<{ ok: boolean; error?: string }>;
  updateProfile: (updates: {
    fullName: string;
    phone: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  saveDeliveryDetails: (details: SavedDeliveryDetails) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const emptySubscribe = () => () => {};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [supabaseProfile, setSupabaseProfile] =
    useState<CustomerProfile | null>(null);
  const [localProfile, setLocalProfile] = useState<CustomerProfile | null>(
    () => (isSupabaseConfigured ? null : loadLocalSession())
  );
  const [savedDelivery, setSavedDelivery] = useState<SavedDeliveryDetails>({
    address: "",
    landmark: "",
  });
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>("signin");
  const [onSuccessCallback, setOnSuccessCallback] = useState<
    (() => void) | null
  >(null);

  const profile = useMemo(() => {
    if (!isHydrated) return null;
    return isSupabaseConfigured ? supabaseProfile : localProfile;
  }, [isHydrated, supabaseProfile, localProfile]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return;
    }

    let isMounted = true;

    async function syncSession(user: User | null) {
      if (!isMounted) return;
      setAuthUser(user);
      if (user) {
        const loadedProfile = await fetchUserProfile(user);
        if (isMounted) {
          setSupabaseProfile(loadedProfile);
          setSavedDelivery(loadSavedDeliveryDetails(user.id));
        }
      } else {
        setSupabaseProfile(null);
        setSavedDelivery(loadSavedDeliveryDetails());
      }
      if (isMounted) {
        setIsLoading(false);
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      syncSession(data.session?.user ?? null);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        syncSession(session?.user ?? null);
      }
    );

    return () => {
      isMounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const openAuthModal = useCallback(
    (mode: AuthModalMode = "signin", onSuccess?: () => void) => {
      setAuthModalMode(mode);
      setOnSuccessCallback(() => onSuccess ?? null);
      setIsAuthModalOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
    setOnSuccessCallback(null);
  }, []);

  const signUp = useCallback(
    async (payload: SignUpPayload) => {
      const result = await signUpWithEmail(payload);
      if (result.ok) {
        if (result.localProfile) {
          setLocalProfile(result.localProfile);
          setSavedDelivery(loadSavedDeliveryDetails(result.localProfile.id));
        }
        if (!result.needsEmailVerification) {
          setIsAuthModalOpen(false);
          if (onSuccessCallback) {
            const cb = onSuccessCallback;
            setOnSuccessCallback(null);
            cb();
          }
        }
      }
      return result;
    },
    [onSuccessCallback]
  );

  const signIn = useCallback(
    async (payload: SignInPayload) => {
      const result = await signInWithEmail(payload);
      if (result.ok) {
        if (result.localProfile) {
          setLocalProfile(result.localProfile);
          setSavedDelivery(loadSavedDeliveryDetails(result.localProfile.id));
        }
        setIsAuthModalOpen(false);
        if (onSuccessCallback) {
          const cb = onSuccessCallback;
          setOnSuccessCallback(null);
          cb();
        }
      }
      return result;
    },
    [onSuccessCallback]
  );

  const signInWithGoogle = useCallback(async () => {
    return signInWithGoogleOAuth();
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    return requestPasswordResetEmail(email);
  }, []);

  const updateProfile = useCallback(
    async (updates: { fullName: string; phone: string }) => {
      const activeId = authUser?.id ?? localProfile?.id;
      const activeEmail = authUser?.email ?? localProfile?.email ?? "";
      if (!activeId) {
        return { ok: false, error: "Your session expired. Please log in again." };
      }
      const result = await updateCustomerProfile(activeId, activeEmail, updates);
      if (result.ok && result.profile) {
        if (isSupabaseConfigured) {
          setSupabaseProfile(result.profile);
        } else {
          setLocalProfile(result.profile);
        }
      }
      return { ok: result.ok, error: result.error };
    },
    [authUser, localProfile]
  );

  const saveDeliveryDetails = useCallback(
    (details: SavedDeliveryDetails) => {
      const activeId = authUser?.id ?? localProfile?.id;
      saveDeliveryDetailsLocally(details, activeId);
      setSavedDelivery(details);
    },
    [authUser, localProfile]
  );

  const signOut = useCallback(async () => {
    await signOutUser();
    setAuthUser(null);
    setSupabaseProfile(null);
    setLocalProfile(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      authUser,
      profile,
      savedDelivery,
      isLoading: isSupabaseConfigured ? isLoading : !isHydrated,
      isConfigured: isSupabaseConfigured,
      isAuthModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      signUp,
      signIn,
      signInWithGoogle,
      requestPasswordReset,
      updateProfile,
      saveDeliveryDetails,
      signOut,
    }),
    [
      authUser,
      profile,
      savedDelivery,
      isLoading,
      isHydrated,
      isAuthModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      signUp,
      signIn,
      signInWithGoogle,
      requestPasswordReset,
      updateProfile,
      saveDeliveryDetails,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
