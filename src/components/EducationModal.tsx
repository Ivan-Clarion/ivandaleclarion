"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Calendar, GraduationCap, Pencil, Plus, Trash2 } from "lucide-react";
import type { EducationItem } from "@/data/portfolio";
import { useAuth } from "@/context/AuthContext";
import { useEducation, usePortfolioActions } from "@/context/PortfolioContext";
import { formatSchoolYearRange, sortEducationHistory } from "@/lib/educationUtils";
import { FloatingModal } from "./FloatingModal";

interface EducationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd?: () => void;
  onEdit?: (item: EducationItem) => void;
}

export function EducationModal({ isOpen, onClose, onAdd, onEdit }: EducationModalProps) {
  const { isAdmin } = useAuth();
  const education = useEducation();
  const { deleteEducation } = usePortfolioActions();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const sortedEducation = useMemo(() => sortEducationHistory(education), [education]);

  const handleDelete = async (id: string) => {
    if (!isAdmin || deletingId) return;
    setDeleteError(null);
    setDeletingId(id);
    try {
      await deleteEducation(id);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete education entry."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <FloatingModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Educational background history"
      maxWidthClassName="max-w-2xl"
    >
      <div className="p-6 sm:p-8 flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pr-8">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
              Academic Record
            </span>
            <h2 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
              Educational Background
            </h2>
          </div>

          {isAdmin && onAdd && (
            <button
              type="button"
              onClick={onAdd}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-medium shadow-sm hover:scale-[1.02] transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Education
            </button>
          )}
        </div>

        {deleteError && (
          <div
            role="alert"
            className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{deleteError}</span>
          </div>
        )}

        {/* Chronological Education List */}
        {sortedEducation.length === 0 ? (
          <div className="py-12 px-6 rounded-2xl bg-surface-container-low/70 border border-outline-variant/30 text-center flex flex-col items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant">
              <GraduationCap className="w-5 h-5" />
            </div>
            <p className="text-sm text-on-surface-variant">
              No educational background entries yet.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3.5">
            {sortedEducation.map((edu, idx) => {
              const isLatest = idx === 0;
              const yearRange = formatSchoolYearRange(
                edu.startYear,
                edu.endYear,
                edu.status
              );
              const isInProgress = edu.status === "In-progress";

              return (
                <div
                  key={edu.id}
                  className="relative flex flex-col gap-3 p-5 rounded-2xl bg-surface-container-low/80 border border-outline-variant/35 hover:border-outline-variant/60 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          isLatest
                            ? "bg-primary text-on-primary shadow-xs"
                            : "bg-surface-container-high text-on-surface border border-outline-variant/40"
                        }`}
                      >
                        <GraduationCap className="w-4 h-4" />
                      </div>

                      <div className="flex flex-col gap-1 min-w-0">
                        <h3 className="text-base sm:text-lg font-bold text-on-surface tracking-tight leading-snug">
                          {edu.schoolName}
                        </h3>
                        <p className="text-sm font-medium text-on-surface-variant leading-snug">
                          {edu.strandCourse}
                        </p>
                      </div>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {onEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(edu)}
                            aria-label={`Edit ${edu.schoolName}`}
                            title="Edit education"
                            className="w-8 h-8 rounded-full bg-surface-container-lowest border border-outline-variant/40 text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/60 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDelete(edu.id)}
                          disabled={deletingId === edu.id}
                          aria-label={`Delete ${edu.schoolName}`}
                          title="Delete education"
                          className="w-8 h-8 rounded-full bg-surface-container-lowest border border-outline-variant/40 text-on-surface-variant hover:bg-red-500 hover:text-white hover:border-red-500 disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-outline-variant/20">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
                      <Calendar className="w-3.5 h-3.5" />
                      {yearRange}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold tracking-[0.02em] ${
                        isInProgress
                          ? "bg-primary text-on-primary shadow-xs"
                          : "bg-surface-container-high text-on-surface border border-outline-variant/35"
                      }`}
                    >
                      {isInProgress && (
                        <span className="w-1.5 h-1.5 rounded-full bg-on-primary" />
                      )}
                      {edu.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </FloatingModal>
  );
}
