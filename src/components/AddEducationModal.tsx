"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence } from "framer-motion";
import { AlertCircle, Calendar, ChevronDown, GraduationCap, Loader2 } from "lucide-react";
import type { EducationItem, EducationStatus } from "@/data/portfolio";
import { usePortfolioActions } from "@/context/PortfolioContext";
import { EDUCATION_STATUSES, formatSchoolYearRange } from "@/lib/educationUtils";
import { FloatingModal } from "./FloatingModal";
import { YearPickerCard } from "./YearPickerCard";

interface AddEducationModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialEducation?: EducationItem | null;
  onSaved?: (saved: EducationItem) => void;
}

function AddEducationForm({
  initialEducation,
  onClose,
  onSaved,
}: {
  initialEducation: EducationItem | null;
  onClose: () => void;
  onSaved?: (saved: EducationItem) => void;
}) {
  const isEditing = initialEducation !== null;
  const { addEducation, updateEducation } = usePortfolioActions();

  const [currentYear] = useState(() => new Date().getFullYear());
  const [schoolName, setSchoolName] = useState(initialEducation?.schoolName ?? "");
  const [strandCourse, setStrandCourse] = useState(initialEducation?.strandCourse ?? "");
  const [status, setStatus] = useState<EducationStatus>(
    initialEducation?.status ?? "Graduated"
  );
  const [startYear, setStartYear] = useState<number>(
    () => initialEducation?.startYear ?? currentYear - 4
  );
  const [endYear, setEndYear] = useState<number>(
    () => initialEducation?.endYear ?? Math.max(initialEducation?.startYear ?? currentYear, currentYear)
  );
  const [activePicker, setActivePicker] = useState<"start" | "end" | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isInProgress = status === "In-progress";
  const periodPreview = formatSchoolYearRange(
    startYear,
    isInProgress ? null : endYear,
    status
  );

  const handleStatusChange = (nextStatus: EducationStatus) => {
    setStatus(nextStatus);
    if (nextStatus === "In-progress") {
      if (activePicker === "end") {
        setActivePicker(null);
      }
    } else if (endYear < startYear) {
      setEndYear(startYear);
    }
    if (error) setError(null);
  };

  const handleStartYearChange = (nextStart: number) => {
    setStartYear(nextStart);
    if (!isInProgress && endYear < nextStart) {
      setEndYear(nextStart);
    }
    if (error) setError(null);
  };

  const handleEndYearChange = (nextEnd: number) => {
    setEndYear(nextEnd);
    if (error) setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;

    if (!schoolName.trim() || !strandCourse.trim()) {
      setError("Please fill in School/University Name and Strand/Course.");
      return;
    }

    if (!isInProgress && endYear < startYear) {
      setError("Ended School Year must be the same as or later than Started School Year.");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      const payload = {
        schoolName: schoolName.trim(),
        strandCourse: strandCourse.trim(),
        status,
        startYear,
        endYear: isInProgress ? null : endYear,
      };

      const saved =
        isEditing && initialEducation
          ? await updateEducation(initialEducation.id, payload)
          : await addEducation(payload);

      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save education entry.");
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

      {/* School / University Name */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="edu-school-name"
          className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
        >
          School / University Name
        </label>
        <input
          id="edu-school-name"
          type="text"
          required
          value={schoolName}
          onChange={(e) => {
            setSchoolName(e.target.value);
            if (error) setError(null);
          }}
          placeholder="e.g. University of the Philippines"
          className="w-full px-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
        />
      </div>

      {/* Strand / Course & Status Dropdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="edu-strand-course"
            className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
          >
            Strand / Course
          </label>
          <input
            id="edu-strand-course"
            type="text"
            required
            value={strandCourse}
            onChange={(e) => {
              setStrandCourse(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. BS in Information Technology"
            className="w-full px-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="edu-status"
            className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
          >
            Status
          </label>
          <div className="relative">
            <select
              id="edu-status"
              value={status}
              onChange={(e) => handleStatusChange(e.target.value as EducationStatus)}
              className="w-full appearance-none px-4 py-3 pr-10 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface focus:outline-none focus:border-primary transition-colors cursor-pointer"
            >
              {EDUCATION_STATUSES.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-on-surface-variant pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>
      </div>

      {/* School Year Picker Panel */}
      <div className="flex flex-col gap-3.5 p-4 rounded-2xl bg-surface-container-low/70 border border-outline-variant/30">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            <Calendar className="w-3.5 h-3.5" />
            School Year
          </span>
          <span className="text-[11px] font-medium text-on-surface-variant">
            {isInProgress ? "Ended year marked as Present" : "Select start & end school year"}
          </span>
        </div>

        {/* School Year Trigger Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-on-surface-variant">
              Started School Year
            </span>
            <button
              type="button"
              onClick={() => setActivePicker((prev) => (prev === "start" ? null : "start"))}
              aria-expanded={activePicker === "start"}
              aria-label={`Select started school year, currently ${startYear}`}
              className={`w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border text-sm text-on-surface flex items-center justify-between gap-2 transition-all cursor-pointer ${
                activePicker === "start"
                  ? "border-primary ring-2 ring-primary/15 shadow-xs"
                  : "border-outline-variant/40 hover:border-primary/50"
              }`}
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <Calendar className="w-4 h-4 text-on-surface-variant" />
                {startYear}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-on-surface-variant transition-transform duration-200 ${
                  activePicker === "start" ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-on-surface-variant">
              Ended School Year
            </span>
            {isInProgress ? (
              <div className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high/50 border border-outline-variant/30 text-sm text-on-surface-variant font-medium flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary" />
                Present
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setActivePicker((prev) => (prev === "end" ? null : "end"))}
                aria-expanded={activePicker === "end"}
                aria-label={`Select ended school year, currently ${endYear}`}
                className={`w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border text-sm text-on-surface flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  activePicker === "end"
                    ? "border-primary ring-2 ring-primary/15 shadow-xs"
                    : "border-outline-variant/40 hover:border-primary/50"
                }`}
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <Calendar className="w-4 h-4 text-on-surface-variant" />
                  {endYear}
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

        {/* Custom Year Picker Card */}
        <AnimatePresence mode="wait">
          {activePicker === "start" && (
            <YearPickerCard
              key="edu-picker-start"
              label="Select Started School Year"
              value={startYear}
              currentYear={currentYear}
              onChange={handleStartYearChange}
              onClose={() => setActivePicker(null)}
            />
          )}
          {activePicker === "end" && !isInProgress && (
            <YearPickerCard
              key="edu-picker-end"
              label="Select Ended School Year"
              value={endYear}
              minYear={startYear}
              currentYear={currentYear}
              onChange={handleEndYearChange}
              onClose={() => setActivePicker(null)}
            />
          )}
        </AnimatePresence>

        {/* Live School Year Preview */}
        <div className="flex items-center justify-between pt-2 border-t border-outline-variant/20 text-xs">
          <span className="text-on-surface-variant flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5" />
            {periodPreview}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-primary text-on-primary font-semibold text-[11px]">
            {status}
          </span>
        </div>
      </div>

      {/* Footer Actions */}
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
          ) : isEditing ? (
            "Save Changes"
          ) : (
            "Add Education"
          )}
        </button>
      </div>
    </form>
  );
}

export function AddEducationModal({
  isOpen,
  onClose,
  initialEducation = null,
  onSaved,
}: AddEducationModalProps) {
  const isEditing = initialEducation !== null;

  return (
    <FloatingModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel={isEditing ? "Edit education background" : "Add education background"}
      maxWidthClassName="max-w-xl"
    >
      <div className="p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-col gap-1 pr-8">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
            Educational Background
          </span>
          <h2 className="font-headline text-2xl font-bold text-on-surface tracking-tight">
            {isEditing ? "Edit Education" : "Add Education"}
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            {isEditing
              ? "Update your school, course or strand, status, and school year details."
              : "Entries are sorted chronologically with your latest academic background highlighted."}
          </p>
        </div>

        {isOpen && (
          <AddEducationForm
            key={initialEducation?.id ?? "new"}
            initialEducation={initialEducation}
            onClose={onClose}
            onSaved={onSaved}
          />
        )}
      </div>
    </FloatingModal>
  );
}
