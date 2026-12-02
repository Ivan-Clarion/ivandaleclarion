"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronLeft, ChevronRight, RotateCcw, X } from "lucide-react";
import { parseYearMonth } from "@/lib/experienceUtils";
import { MOTION_EASE } from "@/lib/motion";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const MIN_YEAR = 1970;
const MAX_YEAR = 2040;
const YEARS_PER_PAGE = 12;

interface MonthYearPickerCardProps {
  label: string;
  value: string; // "YYYY-MM"
  minValue?: string; // "YYYY-MM"
  currentYearMonth: string; // "YYYY-MM"
  onChange: (nextValue: string) => void;
  onClose: () => void;
}

function toYmString(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function MonthYearPickerCard({
  label,
  value,
  minValue,
  currentYearMonth,
  onChange,
  onClose,
}: MonthYearPickerCardProps) {
  const parsedValue = parseYearMonth(value) ?? parseYearMonth(currentYearMonth) ?? { year: 2026, month: 1 };
  const parsedMin = minValue ? parseYearMonth(minValue) : null;
  const parsedNow = parseYearMonth(currentYearMonth);

  const [viewYear, setViewYear] = useState(parsedValue.year);
  const [mode, setMode] = useState<"months" | "years">("months");
  const [yearPageStart, setYearPageStart] = useState(
    () => Math.max(MIN_YEAR, parsedValue.year - 8)
  );

  const minAllowedYear = parsedMin ? Math.max(MIN_YEAR, parsedMin.year) : MIN_YEAR;

  const isMonthDisabled = (year: number, month: number): boolean => {
    if (!parsedMin) return false;
    return year < parsedMin.year || (year === parsedMin.year && month < parsedMin.month);
  };

  const isYearDisabled = (year: number): boolean => {
    if (year < minAllowedYear || year > MAX_YEAR) return true;
    return false;
  };

  const handlePrev = () => {
    if (mode === "months") {
      setViewYear((prev) => Math.max(minAllowedYear, prev - 1));
    } else {
      setYearPageStart((prev) => Math.max(MIN_YEAR, prev - YEARS_PER_PAGE));
    }
  };

  const handleNext = () => {
    if (mode === "months") {
      setViewYear((prev) => Math.min(MAX_YEAR, prev + 1));
    } else {
      setYearPageStart((prev) => Math.min(MAX_YEAR - YEARS_PER_PAGE + 1, prev + YEARS_PER_PAGE));
    }
  };

  const handleToggleMode = () => {
    if (mode === "months") {
      setYearPageStart(
        Math.min(
          MAX_YEAR - YEARS_PER_PAGE + 1,
          Math.max(MIN_YEAR, viewYear - 8)
        )
      );
      setMode("years");
    } else {
      setMode("months");
    }
  };

  const handleSelectYear = (year: number) => {
    if (isYearDisabled(year)) return;
    setViewYear(year);
    setMode("months");
  };

  const handleSelectMonth = (monthIndex: number) => {
    const month = monthIndex + 1;
    if (isMonthDisabled(viewYear, month)) return;
    onChange(toYmString(viewYear, month));
    onClose();
  };

  const handleJumpToday = () => {
    if (!parsedNow) return;
    if (isMonthDisabled(parsedNow.year, parsedNow.month)) return;
    setViewYear(parsedNow.year);
    setMode("months");
    onChange(currentYearMonth);
    onClose();
  };

  const canJumpToday =
    parsedNow !== null && !isMonthDisabled(parsedNow.year, parsedNow.month);

  const canGoPrev =
    mode === "months"
      ? viewYear > minAllowedYear
      : yearPageStart > minAllowedYear;

  const canGoNext =
    mode === "months"
      ? viewYear < MAX_YEAR
      : yearPageStart + YEARS_PER_PAGE - 1 < MAX_YEAR;

  const yearRange = Array.from({ length: YEARS_PER_PAGE }, (_, i) => yearPageStart + i);

  return (
    <motion.div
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
          {canJumpToday && (
            <button
              type="button"
              onClick={handleJumpToday}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low hover:bg-surface-variant/60 border border-outline-variant/30 text-[11px] font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              This Month
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calendar picker"
            className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/50 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Year Adjustment Navigation Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handlePrev}
          disabled={!canGoPrev}
          aria-label={mode === "months" ? "Previous year" : "Previous 12 years"}
          className="w-8 h-8 rounded-full flex items-center justify-center bg-surface-container-low hover:bg-surface-variant/60 border border-outline-variant/30 text-on-surface-variant hover:text-on-surface disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={handleToggleMode}
          aria-label={mode === "months" ? "Choose year" : "Back to months"}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-surface-container-low hover:bg-surface-variant/60 border border-outline-variant/35 text-sm font-semibold text-on-surface tracking-tight transition-colors cursor-pointer"
        >
          <span>
            {mode === "months"
              ? viewYear
              : `${yearRange[0]} – ${yearRange[yearRange.length - 1]}`}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-on-surface-variant transition-transform duration-200 ${
              mode === "years" ? "rotate-180" : ""
            }`}
          />
        </button>

        <button
          type="button"
          onClick={handleNext}
          disabled={!canGoNext}
          aria-label={mode === "months" ? "Next year" : "Next 12 years"}
          className="w-8 h-8 rounded-full flex items-center justify-center bg-surface-container-low hover:bg-surface-variant/60 border border-outline-variant/30 text-on-surface-variant hover:text-on-surface disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Month Grid OR Year Picker Grid */}
      <AnimatePresence mode="wait">
        {mode === "months" ? (
          <motion.div
            key={`months-${viewYear}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: MOTION_EASE }}
            className="grid grid-cols-4 gap-2"
          >
            {MONTH_LABELS.map((monthLabel, idx) => {
              const monthNum = idx + 1;
              const isSelected =
                parsedValue.year === viewYear && parsedValue.month === monthNum;
              const isToday =
                parsedNow?.year === viewYear && parsedNow?.month === monthNum;
              const disabled = isMonthDisabled(viewYear, monthNum);

              return (
                <button
                  key={monthLabel}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSelectMonth(idx)}
                  className={`relative py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                    isSelected
                      ? "bg-primary text-on-primary shadow-sm font-semibold"
                      : isToday
                        ? "bg-surface-container-low text-on-surface border border-primary/40 hover:bg-surface-variant/60"
                        : "bg-surface-container-low/60 text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/50 border border-transparent hover:border-outline-variant/30"
                  }`}
                >
                  {monthLabel}
                </button>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            key={`years-${yearPageStart}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: MOTION_EASE }}
            className="grid grid-cols-4 gap-2"
          >
            {yearRange.map((year) => {
              const isSelected = viewYear === year;
              const isCurrentYr = parsedNow?.year === year;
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
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
