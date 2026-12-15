import React from "react";
import { Badge } from "@/components/ui/Badge";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className = "",
}: SectionHeadingProps) {
  const alignClasses =
    align === "center" ? "text-center items-center mx-auto" : "text-left items-start";

  return (
    <div className={`flex flex-col max-w-2xl ${alignClasses} ${className}`}>
      {eyebrow && (
        <Badge variant="leaf" className="mb-3">
          {eyebrow}
        </Badge>
      )}
      <h2 className="font-heading text-3xl sm:text-4xl font-bold text-mb-forest tracking-tight">
        {title}
      </h2>
      {description && (
        <p className="mt-3 text-base text-mb-muted leading-relaxed">
          {description}
        </p>
      )}
    </div>
  );
}
