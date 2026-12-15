"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  Save,
  User,
  UserPlus,
} from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAuth } from "@/context/AuthContext";

export default function AccountPage() {
  const {
    profile,
    savedDelivery,
    isLoading,
    openAuthModal,
    updateProfile,
    saveDeliveryDetails,
    signOut,
  } = useAuth();

  const [fullNameInput, setFullNameInput] = useState<string | null>(null);
  const [phoneInput, setPhoneInput] = useState<string | null>(null);
  const [addressInput, setAddressInput] = useState<string | null>(null);
  const [landmarkInput, setLandmarkInput] = useState<string | null>(null);

  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [addressSavedMessage, setAddressSavedMessage] = useState<string | null>(
    null
  );

  const fullNameValue = fullNameInput ?? profile?.fullName ?? "";
  const phoneValue = phoneInput ?? profile?.phone ?? "";
  const addressValue = addressInput ?? savedDelivery.address;
  const landmarkValue = landmarkInput ?? savedDelivery.landmark;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileStatus(null);
    setIsSavingProfile(true);
    const res = await updateProfile({
      fullName: fullNameValue,
      phone: phoneValue,
    });
    setIsSavingProfile(false);
    if (!res.ok) {
      setProfileStatus({
        type: "error",
        text: res.error ?? "Failed to update profile.",
      });
    } else {
      setProfileStatus({
        type: "success",
        text: "Profile updated successfully.",
      });
    }
  };

  const handleSaveDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    saveDeliveryDetails({
      address: addressValue.trim(),
      landmark: landmarkValue.trim(),
    });
    setAddressSavedMessage("Delivery details saved locally for quick checkout.");
    setTimeout(() => setAddressSavedMessage(null), 3000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-mb-cream">
      <Navbar />

      <main id="main-content" className="flex-1 py-10 md:py-14">
        <div className="mb-container max-w-4xl">
          <Link
            href="/#menu"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-mb-green hover:text-mb-forest mb-4"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Menu
          </Link>

          {isLoading ? (
            <Card padding="lg" className="text-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-mb-green mx-auto mb-2" />
              <p className="text-sm text-mb-muted">Loading your account...</p>
            </Card>
          ) : !profile ? (
            <Card padding="lg" className="max-w-lg mx-auto text-center space-y-5">
              <div className="h-14 w-14 rounded-2xl bg-mb-tint text-mb-forest flex items-center justify-center mx-auto">
                <Lock className="h-7 w-7 text-mb-green" />
              </div>
              <div>
                <h1 className="font-heading text-2xl font-bold text-mb-forest">
                  Customer Account
                </h1>
                <p className="mt-2 text-sm text-mb-muted leading-relaxed">
                  Log in or create a MuscleBuddy account to view your profile
                  and save your contact details for faster WhatsApp checkout.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={() => openAuthModal("signin")}
                >
                  Login
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  fullWidth
                  onClick={() => openAuthModal("signup")}
                >
                  <UserPlus className="h-4 w-4" />
                  Create Account
                </Button>
              </div>
            </Card>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <Badge variant="leaf" className="mb-2">
                    My Account
                  </Badge>
                  <h1 className="font-heading text-3xl font-bold text-mb-forest">
                    Hello, {profile.fullName}
                  </h1>
                </div>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => signOut()}
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* My Profile & Edit Profile */}
                <Card padding="lg" className="space-y-5">
                  <div className="flex items-center gap-2.5 border-b border-mb-border pb-3">
                    <User className="h-5 w-5 text-mb-green" />
                    <h2 className="font-heading text-lg font-bold text-mb-forest">
                      My Profile
                    </h2>
                  </div>

                  <div className="rounded-xl bg-mb-cream p-3.5 border border-mb-border text-xs space-y-1.5">
                    <p>
                      <span className="text-mb-muted">User ID:</span>{" "}
                      <span className="font-mono text-mb-charcoal">
                        {profile.id}
                      </span>
                    </p>
                    <p>
                      <span className="text-mb-muted">Email:</span>{" "}
                      <span className="font-semibold text-mb-forest">
                        {profile.email}
                      </span>
                    </p>
                    <p>
                      <span className="text-mb-muted">Member Since:</span>{" "}
                      <span className="text-mb-charcoal">
                        {new Date(profile.createdAt).toLocaleDateString("en-IN")}
                      </span>
                    </p>
                  </div>

                  {profileStatus && (
                    <div
                      role="status"
                      className={`rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2 border ${
                        profileStatus.type === "success"
                          ? "bg-mb-tint border-mb-leaf/40 text-mb-forest"
                          : "bg-red-50 border-red-200 text-red-900"
                      }`}
                    >
                      {profileStatus.type === "success" ? (
                        <CheckCircle2 className="h-4 w-4 text-mb-green shrink-0" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-red-700 shrink-0" />
                      )}
                      <span>{profileStatus.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div>
                      <label
                        htmlFor="profile-name"
                        className="block text-xs font-semibold text-mb-charcoal mb-1"
                      >
                        Full Name
                      </label>
                      <input
                        id="profile-name"
                        type="text"
                        required
                        value={fullNameValue}
                        onChange={(e) => setFullNameInput(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl bg-mb-white border border-mb-border text-sm focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="profile-phone"
                        className="block text-xs font-semibold text-mb-charcoal mb-1"
                      >
                        Mobile Number
                      </label>
                      <input
                        id="profile-phone"
                        type="tel"
                        value={phoneValue}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder="10-digit mobile number"
                        className="w-full h-11 px-3.5 rounded-xl bg-mb-white border border-mb-border text-sm focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
                      />
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      disabled={isSavingProfile}
                    >
                      {isSavingProfile ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4" />
                          Save Profile
                        </>
                      )}
                    </Button>
                  </form>
                </Card>

                {/* Saved Delivery Details (LocalStorage convenience) */}
                <Card padding="lg" className="space-y-5">
                  <div className="flex items-center gap-2.5 border-b border-mb-border pb-3">
                    <MapPin className="h-5 w-5 text-mb-green" />
                    <h2 className="font-heading text-lg font-bold text-mb-forest">
                      Saved Details
                    </h2>
                  </div>

                  <p className="text-xs text-mb-muted leading-relaxed">
                    Optionally save your delivery address in this browser to
                    autofill checkout.
                  </p>

                  {addressSavedMessage && (
                    <div
                      role="status"
                      className="rounded-xl bg-mb-tint border border-mb-leaf/40 px-3.5 py-2.5 text-xs text-mb-forest flex items-center gap-2"
                    >
                      <CheckCircle2 className="h-4 w-4 text-mb-green shrink-0" />
                      <span>{addressSavedMessage}</span>
                    </div>
                  )}

                  <form onSubmit={handleSaveDelivery} className="space-y-4">
                    <div>
                      <label
                        htmlFor="saved-address"
                        className="block text-xs font-semibold text-mb-charcoal mb-1"
                      >
                        Delivery Address
                      </label>
                      <textarea
                        id="saved-address"
                        rows={3}
                        value={addressValue}
                        onChange={(e) => setAddressInput(e.target.value)}
                        placeholder="Hostel / Block / Room No. or Street Address"
                        className="w-full p-3.5 rounded-xl bg-mb-white border border-mb-border text-sm focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="saved-landmark"
                        className="block text-xs font-semibold text-mb-charcoal mb-1"
                      >
                        Nearby Landmark
                      </label>
                      <input
                        id="saved-landmark"
                        type="text"
                        value={landmarkValue}
                        onChange={(e) => setLandmarkInput(e.target.value)}
                        placeholder="e.g. Near IIT Patna Main Gate 1"
                        className="w-full h-11 px-3.5 rounded-xl bg-mb-white border border-mb-border text-sm focus:outline-none focus:ring-2 focus:ring-mb-leaf focus:border-mb-forest"
                      />
                    </div>

                    <Button type="submit" variant="outline" size="md">
                      <Save className="h-4 w-4" />
                      Save Delivery Address
                    </Button>
                  </form>
                </Card>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
