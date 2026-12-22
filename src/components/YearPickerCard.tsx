"use client";

import { useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { ChevronLeft, ChevronRight, RotateCcw, X } from "lucide-react";
import { MOTION_EASE } from "@/lib/motion";

const MIN_YEAR = 1950;
const MAX_YEAR = 2045;
const YEARS_PER_PAGE = 12;

interface YearPickerCardProps {
  label: string;
  value: number;
  minYear?: number;
  currentYear: number;
  onChange: (nextYear: number) => void;
  onClose: () => void;
}

export function YearPickerCard({
  label,
  value,
  minYear,
  currentYear,
  onChange,
  onClose,
}: YearPickerCardProps) {
  const minAllowedYear = minYear ? Math.max(MIN_YEAR, minYear) : MIN_YEAR;

  const [yearPageStart, setYearPageStart] = useState(() =>
    Math.min(MAX_YEAR - YEARS_PER_PAGE + 1, Math.max(MIN_YEAR, value - 8))
  );

  const isYearDisabled = (year: number): boolean =>
    year < minAllowedYear || year > MAX_YEAR;

  const canGoPrev = yearPageStart > minAllowedYear;
  const canGoNext = yearPageStart + YEARS_PER_PAGE - 1 < MAX_YEAR;
  const canJumpThisYear = !isYearDisabled(currentYear);

  const handlePrev = () => {
    setYearPageStart((prev) => Math.max(MIN_YEAR, prev - YEARS_PER_PAGE));
  };

  const handleNext = () => {
    setYearPageStart((prev) =>
      Math.min(MAX_YEAR - YEARS_PER_PAGE + 1, prev + YEARS_PER_PAGE)
    );
  };

  const handleSelectYear = (year: number) => {
    if (isYearDisabled(year)) return;
    onChange(year);
    onClose();
  };

  const handleJumpThisYear = () => {
    if (!canJumpThisYear) return;
    onChange(currentYear);
    onClose();
  };

  const yearRange = Array.from({ length: YEARS_PER_PAGE }, (_, i) => yearPageStart + i);

  return (
    <m.div
      initial={{ opacity: 0, y: -8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.98 }}
      transition={{ duration: 0.22, ease: MOTION_EASE }}
      className="rounded-2xl bg-surface-container-lowest border border-outline-variant/45 shadow-[0_14px_40px_rgba(0,0,0,0.08)] p-4 flex flex-col gap-3.5"
    >
      {/* Top Meta Bar */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant/25">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          {canJumpThisYear && (
            <button
              type="button"
              onClick={handleJumpThisYear}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low hover:bg-surface-variant/60 border border-outline-variant/30 text-[11px] font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              This Year
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close year picker"
            className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/50 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Year Range Navigation Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handlePrev}
          disabled={!canGoPrev}
          aria-label="Previous 12 years"
          className="w-8 h-8 rounded-full flex items-center justify-center bg-surface-container-low hover:bg-surface-variant/60 border border-outline-variant/30 text-on-surface-variant hover:text-on-surface disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-surface-container-low border border-outline-variant/35 text-sm font-semibold text-on-surface tracking-tight">
          {yearRange[0]} – {yearRange[yearRange.length - 1]}
        </span>

        <button
          type="button"
          onClick={handleNext}
          disabled={!canGoNext}
          aria-label="Next 12 years"
          className="w-8 h-8 rounded-full flex items-center justify-center bg-surface-container-low hover:bg-surface-variant/60 border border-outline-variant/30 text-on-surface-variant hover:text-on-surface disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* 4x3 Year Grid */}
      <AnimatePresence mode="wait">
        <m.div
          key={`years-${yearPageStart}`}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: MOTION_EASE }}
          className="grid grid-cols-4 gap-2"
        >
          {yearRange.map((year) => {
            const isSelected = value === year;
            const isCurrentYr = currentYear === year;
            const disabled = isYearDisabled(year);

            return (
              <button
                key={year}
                type="button"
                disabled={disabled}
                onClick={() => handleSelectYear(year)}
                className={`py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                  isSelected
                    ? "bg-primary text-on-primary shadow-sm font-semibold"
                    : isCurrentYr
                      ? "bg-surface-container-low text-on-surface border border-primary/40 hover:bg-surface-variant/60"
                      : "bg-surface-container-low/60 text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/50 border border-transparent hover:border-outline-variant/30"
                }`}
              >
                {year}
              </button>
            );
          })}
        </m.div>
      </AnimatePresence>
    </m.div>
  );
}
