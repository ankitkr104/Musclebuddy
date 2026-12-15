"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

const NAV_LINKS = [
  { label: "Home", href: "/#home" },
  { label: "Explore Menu", href: "/#menu" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

function getInitials(name?: string): string {
  if (!name) return "MB";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Navbar() {
  const { totalItems, isHydrated, openCart } = useCart();
  const { profile, isLoading, openAuthModal, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [cursorGlow, setCursorGlow] = useState({ x: 0, y: 0, active: false });
  const navBarRef = useRef<HTMLDivElement | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    const updateProgress = () => {
      const next = Math.min(1, Math.max(0, window.scrollY / 360));
      setScrollProgress((prev) => (Math.abs(prev - next) < 0.004 ? prev : next));
    };
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateProgress);
    };
    rafId = requestAnimationFrame(updateProgress);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const isScrolled = scrollProgress > 0.12;
  const easedProgress = 1 - Math.pow(1 - scrollProgress, 1.6);

  const handleNavMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = navBarRef.current?.getBoundingClientRect();
    if (!rect) return;
    setCursorGlow({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  const handleNavMouseLeave = () => {
    setCursorGlow((prev) => (prev.active ? { ...prev, active: false } : prev));
  };

  const count = isHydrated ? totalItems : 0;
  const firstName = profile?.fullName.split(" ")[0] || "Account";
  const initials = getInitials(profile?.fullName);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [profileMenuOpen]);

  return (
    <>
      <header
        className="fixed top-0 left-0 right-0 z-40 transition-[padding] duration-200 ease-out"
        style={{
          paddingTop: `${(easedProgress * 12).toFixed(1)}px`,
          paddingLeft: `${(easedProgress * 16).toFixed(1)}px`,
          paddingRight: `${(easedProgress * 16).toFixed(1)}px`,
        }}
      >
      <div
        ref={navBarRef}
        onMouseMove={handleNavMouseMove}
        onMouseLeave={handleNavMouseLeave}
        style={{
          maxWidth: `min(100%, calc(${((1 - easedProgress) * 100).toFixed(2)}% + ${(
            easedProgress * 1024
          ).toFixed(1)}px))`,
          borderRadius: `${(easedProgress * 36).toFixed(1)}px`,
          backgroundColor: `rgba(247, 245, 234, ${(easedProgress * 0.78).toFixed(3)})`,
          borderColor: `rgba(131, 184, 90, ${(easedProgress * 0.45).toFixed(3)})`,
          borderWidth: "1px",
          borderStyle: "solid",
          backdropFilter: `blur(${(easedProgress * 18).toFixed(1)}px) saturate(${Math.round(
            100 + easedProgress * 30
          )}%)`,
          WebkitBackdropFilter: `blur(${(easedProgress * 18).toFixed(1)}px) saturate(${Math.round(
            100 + easedProgress * 30
          )}%)`,
          boxShadow: `0 14px 38px -10px rgba(24, 61, 41, ${(
            easedProgress * 0.24
          ).toFixed(3)}), inset 0 1px 0 rgba(255, 255, 255, ${(
            easedProgress * 0.88
          ).toFixed(3)})`,
        }}
        className="relative mx-auto transition-all duration-200 ease-out"
      >
        {/* Cursor-following glassy border spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[1px] transition-opacity duration-300"
          style={{
            borderRadius: `${(easedProgress * 36).toFixed(1)}px`,
            padding: "1.5px",
            opacity: cursorGlow.active ? Math.min(1, 0.25 + easedProgress * 0.75) : 0,
            background: `radial-gradient(220px circle at ${cursorGlow.x}px ${cursorGlow.y}px, rgba(131, 184, 90, 0.95), rgba(255, 255, 255, 0.9) 35%, transparent 72%)`,
            WebkitMask:
              "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "xor",
            mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            maskComposite: "exclude",
          }}
        />
        {/* Subtle inner glass sheen following cursor */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-300"
          style={{
            borderRadius: `${(easedProgress * 36).toFixed(1)}px`,
            opacity: cursorGlow.active ? Math.min(1, 0.2 + easedProgress * 0.8) : 0,
            background: `radial-gradient(260px circle at ${cursorGlow.x}px ${cursorGlow.y}px, rgba(255, 255, 255, 0.28), rgba(131, 184, 90, 0.08) 45%, transparent 72%)`,
          }}
        />
        <div
          style={{
            height: `${(68 - easedProgress * 10).toFixed(1)}px`,
          }}
          className={`relative z-10 flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] gap-2 sm:gap-4 transition-[padding] duration-200 ease-out ${
            isScrolled ? "px-4 sm:px-6" : "mb-container"
          }`}
        >
        <div className="justify-self-start shrink-0">
          <BrandLogo variant="dark" size="sm" href="/" showTagline />
        </div>

        {/* Desktop Navigation (Centered) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center justify-center justify-self-center gap-8 text-sm font-medium text-mb-charcoal"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="relative py-1 whitespace-nowrap text-mb-charcoal hover:text-mb-forest transition-colors after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:origin-center after:scale-x-0 after:bg-mb-leaf after:transition-transform after:duration-300 after:ease-out hover:after:scale-x-100"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Corner Actions: Cart, Circular Profile Button */}
        <div className="flex items-center justify-end justify-self-end gap-2.5 sm:gap-3 shrink-0">
          {/* Cart Button */}
          <button
            type="button"
            onClick={openCart}
            aria-label={`Open shopping cart with ${count} items`}
            className="relative inline-flex items-center justify-center h-10 w-10 rounded-full bg-mb-cream border border-mb-border text-mb-forest hover:bg-mb-tint hover:border-mb-leaf/50 transition-colors cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" />
            <span
              className={`absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full text-[11px] font-heading font-bold flex items-center justify-center transition-colors ${
                count > 0
                  ? "bg-mb-leaf text-mb-forest"
                  : "bg-mb-forest text-mb-white"
              }`}
            >
              {count}
            </span>
          </button>

          {/* Circular Profile Button in Right Corner */}
          {!isLoading && (
            <div ref={profileMenuRef} className="relative">
              {profile ? (
                <>
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                    aria-expanded={profileMenuOpen}
                    aria-haspopup="menu"
                    aria-label={`Account menu for ${profile.fullName}`}
                    title={profile.fullName}
                    className="h-10 w-10 rounded-full bg-mb-forest text-mb-white border-2 border-mb-leaf/70 hover:bg-mb-forest-hover font-heading text-xs font-bold inline-flex items-center justify-center shadow-xs transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mb-leaf"
                  >
                    {initials}
                  </button>

                  <div
                    role="menu"
                    aria-hidden={!profileMenuOpen}
                    className={`absolute right-0 mt-2.5 w-52 rounded-2xl bg-mb-white/95 backdrop-blur-xl border border-mb-border shadow-xl p-2 z-50 origin-top-right transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      profileMenuOpen
                        ? "opacity-100 translate-y-0 scale-100 pointer-events-auto"
                        : "opacity-0 -translate-y-2 scale-95 pointer-events-none"
                    }`}
                  >
                    <div className="px-3 py-2 border-b border-mb-border mb-1">
                      <p className="font-heading text-xs font-bold text-mb-forest truncate">
                        {profile.fullName}
                      </p>
                      <p className="text-[11px] text-mb-muted truncate">
                        {profile.email}
                      </p>
                    </div>

                    <Link
                      href="/account"
                      role="menuitem"
                      tabIndex={profileMenuOpen ? 0 : -1}
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-mb-charcoal hover:bg-mb-tint hover:text-mb-forest transition-colors"
                    >
                      <User className="h-3.5 w-3.5 text-mb-green" />
                      <span>My Profile</span>
                    </Link>

                    <Link
                      href="/orders"
                      role="menuitem"
                      tabIndex={profileMenuOpen ? 0 : -1}
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-mb-charcoal hover:bg-mb-tint hover:text-mb-forest transition-colors"
                    >
                      <Package className="h-3.5 w-3.5 text-mb-green" />
                      <span>My Orders</span>
                    </Link>

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={profileMenuOpen ? 0 : -1}
                      onClick={() => {
                        setProfileMenuOpen(false);
                        signOut();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors cursor-pointer text-left mt-1 border-t border-mb-border pt-2.5"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Logout</span>
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuthModal("signin")}
                  aria-label="Login or Create Account"
                  title="Login / Create Account"
                  className="h-10 w-10 rounded-full bg-mb-cream border border-mb-border text-mb-forest hover:bg-mb-tint hover:border-mb-leaf/60 inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mb-leaf"
                >
                  <User className="h-4 w-4 text-mb-green" />
                </button>
              )}
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            className="lg:hidden inline-flex items-center justify-center h-10 w-10 rounded-full border border-mb-border bg-mb-white text-mb-forest hover:bg-mb-tint transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className={`lg:hidden transition-all duration-300 ${
            isScrolled
              ? "mx-auto max-w-5xl mt-2 rounded-2xl border border-mb-leaf/35 bg-mb-white/90 backdrop-blur-xl shadow-xl"
              : "border-t border-mb-border bg-mb-white"
          }`}
        >
          <nav
            aria-label="Mobile Navigation"
            className="mb-container py-4 flex flex-col gap-2"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl text-sm font-medium text-mb-charcoal hover:bg-mb-tint hover:text-mb-forest transition-colors"
              >
                {item.label}
              </Link>
            ))}

            {!isLoading &&
              (profile ? (
                <div className="mt-1 space-y-2">
                  <Link
                    href="/orders"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2.5 rounded-xl bg-mb-cream border border-mb-border text-sm font-heading font-semibold text-mb-forest"
                  >
                    My Orders
                  </Link>
                  <div className="px-3 py-2.5 rounded-xl bg-mb-tint flex items-center justify-between text-sm font-medium text-mb-forest">
                    <Link
                      href="/account"
                      onClick={() => setMobileMenuOpen(false)}
                      className="font-semibold underline"
                    >
                      My Profile ({firstName})
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        signOut();
                        setMobileMenuOpen(false);
                      }}
                      className="text-xs font-bold text-red-700 cursor-pointer"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal("signin");
                  }}
                  className="mt-1 px-3 py-2.5 rounded-xl bg-mb-cream border border-mb-border text-sm font-heading font-semibold text-mb-forest text-left cursor-pointer"
                >
                  Login / Create Account
                </button>
              ))}
          </nav>
        </div>
      )}
      </header>
      <div className="h-16 sm:h-18 shrink-0" aria-hidden="true" />
    </>
  );
}
