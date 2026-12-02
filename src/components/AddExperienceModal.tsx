"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence } from "framer-motion";
import { AlertCircle, Briefcase, Calendar, ChevronDown, Loader2 } from "lucide-react";
import { usePortfolioActions } from "@/context/PortfolioContext";
import {
  calculateExperienceDuration,
  formatExperiencePeriod,
  formatShortMonthYear,
  getCurrentYearMonth,
  parseYearMonth,
} from "@/lib/experienceUtils";
import { FloatingModal } from "./FloatingModal";
import { MonthYearPickerCard } from "./MonthYearPickerCard";

interface AddExperienceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function AddExperienceForm({ onClose }: { onClose: () => void }) {
  const { addExperience } = usePortfolioActions();
  const [initialYm] = useState(() => getCurrentYearMonth());
  const [role, setRole] = useState("");
  const [company, setCompany] = useState("");
  const [startDate, setStartDate] = useState(initialYm);
  const [endDate, setEndDate] = useState(initialYm);
  const [isCurrent, setIsCurrent] = useState(true);
  const [activePicker, setActivePicker] = useState<"start" | "end" | null>(null);
  const [details, setDetails] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nowYearMonth = parseYearMonth(initialYm);

  const calculatedDuration = calculateExperienceDuration(
    startDate,
    isCurrent ? null : endDate,
    isCurrent,
    nowYearMonth
  );
  const formattedPeriod = formatExperiencePeriod(
    startDate,
    isCurrent ? null : endDate,
    isCurrent
  );

  const handleStartDateChange = (nextStart: string) => {
    setStartDate(nextStart);
    if (!isCurrent && endDate < nextStart) {
      setEndDate(nextStart);
    }
    if (error) setError(null);
  };

  const handleEndDateChange = (nextEnd: string) => {
    setEndDate(nextEnd);
    if (error) setError(null);
  };

  const handleCurrentToggle = (checked: boolean) => {
    setIsCurrent(checked);
    if (checked && activePicker === "end") {
      setActivePicker(null);
    }
    if (!checked && endDate < startDate) {
      setEndDate(startDate);
    }
    if (error) setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    if (!role.trim() || !company.trim() || !startDate || !details.trim()) {
      setError("Please fill in all required fields.");
      return;
    }
    if (!isCurrent && (!endDate || endDate < startDate)) {
      setError("End date must be the same as or later than start date.");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await addExperience({
        role: role.trim(),
        company: company.trim(),
        startDate,
        endDate: isCurrent ? null : endDate,
        current: isCurrent,
        description: details.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save experience.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Role & Company */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="exp-role"
            className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
          >
            Role
          </label>
          <input
            id="exp-role"
            type="text"
            required
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. Lead Software Engineer"
            className="w-full px-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="exp-company"
            className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
          >
            Company
          </label>
          <input
            id="exp-company"
            type="text"
            required
            value={company}
            onChange={(e) => {
              setCompany(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. Acme Cloud Systems"
            className="w-full px-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
          />
        </div>
      </div>

      {/* Dates & Currently Working Toggle */}
      <div className="flex flex-col gap-3.5 p-4 rounded-2xl bg-surface-container-low/70 border border-outline-variant/30">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            <Calendar className="w-3.5 h-3.5" />
            Employment Period
          </span>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-on-surface cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isCurrent}
              onChange={(e) => handleCurrentToggle(e.target.checked)}
              className="w-4 h-4 rounded accent-primary cursor-pointer"
            />
            Currently working here
          </label>
        </div>

        {/* Date Trigger Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-on-surface-variant">Started</span>
            <button
              type="button"
              onClick={() => setActivePicker((prev) => (prev === "start" ? null : "start"))}
              aria-expanded={activePicker === "start"}
              aria-label={`Select start date, currently ${formatShortMonthYear(startDate)}`}
              className={`w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border text-sm text-on-surface flex items-center justify-between gap-2 transition-all cursor-pointer ${
                activePicker === "start"
                  ? "border-primary ring-2 ring-primary/15 shadow-xs"
                  : "border-outline-variant/40 hover:border-primary/50"
              }`}
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <Calendar className="w-4 h-4 text-on-surface-variant" />
                {formatShortMonthYear(startDate)}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-on-surface-variant transition-transform duration-200 ${
                  activePicker === "start" ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-on-surface-variant">Ended</span>
            {isCurrent ? (
              <div className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high/50 border border-outline-variant/30 text-sm text-on-surface-variant font-medium flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary" />
                Present (Auto-counted)
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setActivePicker((prev) => (prev === "end" ? null : "end"))}
                aria-expanded={activePicker === "end"}
                aria-label={`Select end date, currently ${formatShortMonthYear(endDate)}`}
                className={`w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border text-sm text-on-surface flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  activePicker === "end"
                    ? "border-primary ring-2 ring-primary/15 shadow-xs"
                    : "border-outline-variant/40 hover:border-primary/50"
                }`}
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <Calendar className="w-4 h-4 text-on-surface-variant" />
                  {formatShortMonthYear(endDate)}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-on-surface-variant transition-transform duration-200 ${
                    activePicker === "end" ? "rotate-180" : ""
                  }`}
                />
              </button>
            )}
          </div>
        </div>

        {/* Custom Calendar Option Card with Year Picker Adjustment */}
        <AnimatePresence mode="wait">
          {activePicker === "start" && (
            <MonthYearPickerCard
              key="picker-start"
              label="Select Start Month & Year"
              value={startDate}
              currentYearMonth={initialYm}
              onChange={handleStartDateChange}
              onClose={() => setActivePicker(null)}
            />
          )}
          {activePicker === "end" && !isCurrent && (
            <MonthYearPickerCard
              key="picker-end"
              label="Select End Month & Year"
              value={endDate}
              minValue={startDate}
              currentYearMonth={initialYm}
              onChange={handleEndDateChange}
              onClose={() => setActivePicker(null)}
            />
          )}
        </AnimatePresence>

        {/* Live Duration Preview */}
        {calculatedDuration && (
          <div className="flex items-center justify-between pt-2 border-t border-outline-variant/20 text-xs">
            <span className="text-on-surface-variant flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5" />
              {formattedPeriod}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-primary text-on-primary font-semibold text-[11px]">
              {calculatedDuration}
            </span>
          </div>
        )}
      </div>

      {/* Details */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="exp-details"
          className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
        >
          Details
        </label>
        <textarea
          id="exp-details"
          required
          rows={3}
          value={details}
          onChange={(e) => {
            setDetails(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Summarize key achievements, architectures built, and impact..."
          className="w-full px-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors resize-none"
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-outline-variant/30">
        <button
          type="button"
          onClick={onClose}
          disabled={isSaving}
          className="px-5 py-2.5 rounded-full text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/50 transition-colors cursor-pointer disabled:opacity-40"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-sm font-medium shadow-sm hover:scale-[1.02] disabled:opacity-40 transition-all cursor-pointer inline-flex items-center gap-2"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Add Experience"
          )}
        </button>
      </div>
    </form>
  );
}

export function AddExperienceModal({ isOpen, onClose }: AddExperienceModalProps) {
  return (
    <FloatingModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Add work experience"
      maxWidthClassName="max-w-xl"
    >
      <div className="p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-col gap-1 pr-8">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
            Work Experience &amp; Track Record
          </span>
          <h2 className="font-headline text-2xl font-bold text-on-surface tracking-tight">
            Add Work Experience
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Duration is automatically calculated and roles are sorted chronologically.
          </p>
        </div>

        {isOpen && <AddExperienceForm onClose={onClose} />}
      </div>
    </FloatingModal>
  );
}
