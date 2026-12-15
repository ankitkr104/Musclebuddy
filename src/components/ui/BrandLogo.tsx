import Image from "next/image";
import Link from "next/link";

interface BrandLogoProps {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  href?: string;
  showTagline?: boolean;
}

export function BrandLogo({
  variant = "dark",
  size = "md",
  href = "/",
  showTagline = false,
}: BrandLogoProps) {
  const isLightOnDark = variant === "light";

  const sizeClasses = {
    sm: {
      imgBox: "h-8 w-8 sm:h-9 sm:w-9",
      imgPx: 36,
      title: "text-base sm:text-lg",
      tagline: "text-[8.5px]",
    },
    md: {
      imgBox: "h-9 w-9 sm:h-11 sm:w-11",
      imgPx: 44,
      title: "text-lg sm:text-xl",
      tagline: "text-[10px]",
    },
    lg: {
      imgBox: "h-14 w-14",
      imgPx: 56,
      title: "text-2xl",
      tagline: "text-[11px]",
    },
  }[size];

  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden rounded-xl bg-mb-white border ${
          isLightOnDark ? "border-mb-white/20 p-0.5" : "border-mb-border p-0.5"
        } ${sizeClasses.imgBox}`}
      >
        <Image
          src="/images/musclebuddy-logo.png"
          alt="MuscleBuddy Official Logo"
          width={sizeClasses.imgPx}
          height={sizeClasses.imgPx}
          className="object-contain h-full w-full"
          priority
        />
      </span>

      <span className="flex flex-col leading-none">
        <span
          className={`font-heading font-extrabold tracking-tight ${sizeClasses.title}`}
        >
          <span className={isLightOnDark ? "text-mb-white" : "text-mb-forest"}>
            Muscle
          </span>
          <span className="text-mb-leaf">Buddy</span>
        </span>
        {showTagline && (
          <span
            className={`hidden sm:inline-block mt-0.5 font-sans font-semibold uppercase tracking-[0.12em] ${sizeClasses.tagline} ${
              isLightOnDark ? "text-mb-cream/85" : "text-mb-muted"
            }`}
          >
            Choose Healthy • Live Stronger
          </span>
        )}
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      aria-label="MuscleBuddy Home"
      className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mb-leaf rounded-xl"
    >
      {content}
    </Link>
  );
}
