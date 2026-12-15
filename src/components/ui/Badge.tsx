import React from "react";

type BadgeVariant = "leaf" | "forest" | "neutral" | "veg" | "non-veg";

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  leaf: "bg-mb-tint text-mb-forest border border-mb-leaf/40",
  forest: "bg-mb-forest text-mb-white border border-mb-forest",
  neutral: "bg-mb-cream text-mb-charcoal border border-mb-border",
  veg: "bg-mb-tint text-mb-green border border-mb-leaf/45",
  "non-veg": "bg-amber-50 text-amber-900 border border-amber-200",
};

export function Badge({
  variant = "leaf",
  children,
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold leading-none ${BADGE_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
