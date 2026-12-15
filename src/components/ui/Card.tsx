import React from "react";

interface CardProps {
  children: React.ReactNode;
  interactive?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
  className?: string;
}

const PADDING_CLASSES = {
  none: "",
  sm: "p-4",
  md: "p-6",
  lg: "p-8",
};

export function Card({
  children,
  interactive = false,
  padding = "md",
  className = "",
}: CardProps) {
  return (
    <div
      className={`mb-card ${interactive ? "mb-card-interactive" : ""} ${
        PADDING_CLASSES[padding]
      } ${className}`}
    >
      {children}
    </div>
  );
}
