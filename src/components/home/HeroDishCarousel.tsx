"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Dumbbell, Sparkles } from "lucide-react";
import { MEALS } from "@/data/meals";

const HERO_SLIDES = MEALS.map((meal) => ({
  id: meal.id,
  name: meal.name,
  subtitle: meal.subtitle ?? "MuscleBuddy Official",
  imageUrl: meal.imageUrl,
  protein: meal.nutrition.protein,
  priceLabel: meal.sizes
    ? `₹${meal.sizes[0].priceInr} / ₹${meal.sizes[1].priceInr}`
    : `₹${meal.priceInr}`,
}));

export function HeroDishCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const currentSlide = HERO_SLIDES[activeIndex];

  const handlePrev = () => {
    setActiveIndex(
      (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
    );
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  return (
    <div
      className="relative rounded-3xl bg-mb-white p-3 sm:p-4 border border-mb-border shadow-[var(--mb-shadow-card-hover)]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      {/* Horizontal Sliding Viewport */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-mb-cream">
        <div
          className="flex h-full w-full transition-transform duration-700 ease-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {HERO_SLIDES.map((slide, idx) => (
            <div
              key={slide.id}
              className="relative h-full w-full shrink-0"
              aria-hidden={idx !== activeIndex}
            >
              <Image
                src={slide.imageUrl}
                alt={slide.name}
                fill
                priority={idx === 0}
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>

        {/* Left / Right Subtle Navigation Arrows */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous dish"
          className="absolute left-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-mb-white/90 hover:bg-mb-white text-mb-forest border border-mb-border shadow-sm flex items-center justify-center transition-all cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Next dish"
          className="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-mb-white/90 hover:bg-mb-white text-mb-forest border border-mb-border shadow-sm flex items-center justify-center transition-all cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        {/* Top Slide Counter Dots */}
        <div
          role="tablist"
          aria-label="Featured dishes"
          className="absolute top-3 right-3 flex items-center gap-1.5 rounded-full bg-mb-charcoal/55 backdrop-blur-xs px-2.5 py-1.5"
        >
          {HERO_SLIDES.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Show ${slide.name}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  isActive
                    ? "w-5 bg-mb-leaf"
                    : "w-2 bg-mb-white/60 hover:bg-mb-white"
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Dynamic Floating Dish Info Card */}
      <Link
        href="#menu"
        className="mt-3 sm:mt-0 sm:absolute sm:bottom-7 sm:left-7 sm:right-7 rounded-2xl bg-mb-white/95 backdrop-blur-sm border border-mb-border p-3.5 shadow-[var(--mb-shadow-card)] flex items-center justify-between gap-4 hover:border-mb-leaf/60 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-11 w-11 rounded-xl bg-mb-tint border border-mb-leaf/40 shrink-0 hidden sm:flex items-center justify-center text-mb-forest">
            <Sparkles className="h-5 w-5 text-mb-green" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-mb-green truncate">
              {currentSlide.subtitle}
            </p>
            <p className="font-heading text-sm sm:text-base font-bold text-mb-forest leading-tight truncate">
              {currentSlide.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1 rounded-full bg-mb-tint px-2.5 py-1 text-xs font-semibold text-mb-forest border border-mb-leaf/40">
            <Dumbbell className="h-3.5 w-3.5 text-mb-green" />
            {currentSlide.protein}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-mb-forest px-2.5 py-1 text-xs font-heading font-bold text-mb-white">
            {currentSlide.priceLabel}
          </span>
        </div>
      </Link>
    </div>
  );
}
