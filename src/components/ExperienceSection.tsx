"use client";

import { memo, useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { m, useInView } from "framer-motion";
import { ArrowUpDown, ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import type { ExperienceItem } from "@/data/portfolio";
import { useAuth } from "@/context/AuthContext";
import {
  useExperiences,
  usePortfolioActions,
  usePortfolioLoading,
} from "@/context/PortfolioContext";
import {
  calculateExperienceDuration,
  formatExperiencePeriod,
  sortExperiences,
  type ExperienceSortOrder,
  type YearMonth,
} from "@/lib/experienceUtils";
import { MOTION_EASE, VIEWPORT_ONCE, VIEWPORT_SOME } from "@/lib/motion";
import { ExperienceSkeleton } from "./Skeletons";

const AddExperienceModal = dynamic(
  () => import("./AddExperienceModal").then((mod) => mod.AddExperienceModal),
  { ssr: false }
);

let cachedClientNow: YearMonth | null = null;

function subscribeNoop(): () => void {
  return () => {};
}

function getClientYearMonthSnapshot(): YearMonth | null {
  if (typeof window === "undefined") return null;
  if (!cachedClientNow) {
    const now = new Date();
    cachedClientNow = { year: now.getFullYear(), month: now.getMonth() + 1 };
  }
  return cachedClientNow;
}

function getServerYearMonthSnapshot(): YearMonth | null {
  return null;
}

interface ExperienceTimelineRowProps {
  exp: ExperienceItem;
  idx: number;
  isAdmin: boolean;
  isVisible: boolean;
  clientNow: YearMonth | null;
  onDelete: (id: string) => void;
}

const ExperienceTimelineRow = memo(function ExperienceTimelineRow({
  exp,
  idx,
  isAdmin,
  isVisible,
  clientNow,
  onDelete,
}: ExperienceTimelineRowProps) {
  const isLeft = idx % 2 === 0;
  const displayIndex = String(idx + 1).padStart(2, "0");
  const periodLabel = formatExperiencePeriod(exp.startDate, exp.endDate, exp.current);
  const durationLabel = calculateExperienceDuration(
    exp.startDate,
    exp.endDate,
    exp.current,
    clientNow
  );

  const card = (
    <m.div
      initial={{ opacity: 0, x: isLeft ? -26 : 26, y: 18 }}
      animate={isVisible ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, x: isLeft ? -26 : 26, y: 18 }}
      transition={{
        duration: 0.52,
        delay: Math.min(idx, 3) * 0.06,
        ease: MOTION_EASE,
      }}
      className="group relative flex flex-col justify-between p-6 sm:p-8 rounded-[2rem] bg-surface-container-lowest/80 backdrop-blur-md border border-outline-variant/40 shadow-[0_8px_32px_rgba(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)] hover:scale-[1.01] transition-all duration-300"
    >
      {isAdmin && (
        <button
          type="button"
          onClick={() => onDelete(exp.id)}
          aria-label={`Delete ${exp.role} at ${exp.company}`}
          title="Delete experience"
          className="absolute -top-2.5 -right-2.5 z-30 w-8 h-8 rounded-full bg-surface-container-lowest border border-outline-variant/50 text-on-surface-variant hover:bg-red-500 hover:text-white hover:border-red-500 shadow-md flex items-center justify-center transition-all cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span
            className={`w-8 h-8 rounded-full text-[12px] font-semibold flex items-center justify-center ${
              exp.current
                ? "bg-primary text-on-primary shadow-sm"
                : "bg-surface-container-high text-on-surface border border-outline-variant/40"
            }`}
          >
            {displayIndex}
          </span>
          <span className="px-3 py-1 rounded-full bg-surface-container-high/50 text-on-surface text-[11px] font-medium tracking-[0.04em]">
            {durationLabel}
          </span>
        </div>

        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            {periodLabel}
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-on-surface tracking-tight mt-1">
            {exp.role}
          </h3>
          <p className="text-sm font-medium text-on-surface-variant">{exp.company}</p>
        </div>

        <p className="text-sm text-on-surface-variant leading-relaxed">{exp.description}</p>
      </div>
    </m.div>
  );

  return (
    <div className="relative flex flex-col md:flex-row items-center w-full">
      {isLeft ? (
        <>
          <div className="w-full md:w-1/2 md:pr-12">{card}</div>
          <div
            className={`hidden md:flex absolute left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-surface-container-lowest border-2 items-center justify-center shadow-sm z-20 ${
              exp.current ? "border-primary" : "border-outline-variant/50"
            }`}
          >
            <div
              className={`w-2 h-2 rounded-full ${
                exp.current ? "bg-primary" : "bg-outline-variant/50"
              }`}
            />
          </div>
          <div className="hidden md:block w-1/2 md:pl-12" />
        </>
      ) : (
        <>
          <div className="hidden md:block w-1/2 md:pr-12" />
          <div
            className={`hidden md:flex absolute left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-surface-container-lowest border-2 items-center justify-center shadow-sm z-20 ${
              exp.current ? "border-primary" : "border-outline-variant/50"
            }`}
          >
            <div
              className={`w-2 h-2 rounded-full ${
                exp.current ? "bg-primary" : "bg-outline-variant/50"
              }`}
            />
          </div>
          <div className="w-full md:w-1/2 md:pl-12">{card}</div>
        </>
      )}
    </div>
  );
});

export function ExperienceSection() {
  const { isAdmin } = useAuth();
  const experiences = useExperiences();
  const loading = usePortfolioLoading();
  const { deleteExperience } = usePortfolioActions();

  const clientNow = useSyncExternalStore(
    subscribeNoop,
    getClientYearMonthSnapshot,
    getServerYearMonthSnapshot
  );

  const [isExpanded, setIsExpanded] = useState(false);
  const [sortOrder, setSortOrder] = useState<ExperienceSortOrder>("desc");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isTimelineInView = useInView(containerRef, VIEWPORT_SOME);

  const sortedExperiences = useMemo(
    () => sortExperiences(experiences, sortOrder),
    [experiences, sortOrder]
  );

  const handleDelete = useCallback(
    (id: string) => {
      setDeleteError(null);
      void deleteExperience(id).catch((err: unknown) => {
        setDeleteError(
          err instanceof Error ? err.message : "Failed to delete work experience."
        );
      });
    },
    [deleteExperience]
  );

  const handleToggle = () => {
    if (isExpanded) {
      setIsExpanded(false);
      containerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else {
      setIsExpanded(true);
    }
  };

  const toggleSortOrder = () => {
    setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"));
  };

  const expandedMaxHeight = Math.max(1600, sortedExperiences.length * 420);

  return (
    <section
      id="experience"
      className="relative w-full py-20 px-6 md:px-12 border-t border-outline-variant/30 overflow-hidden scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-12 relative z-10">
        {/* Section Heading — Justify Between */}
        <m.div
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.55, ease: MOTION_EASE }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6"
        >
          <div className="flex flex-col gap-2 text-center md:text-left">
            <h2 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-bold text-on-surface tracking-tight leading-tight">
              Work Experience &amp; Track Record
            </h2>
            <p className="text-on-surface-variant max-w-2xl text-base sm:text-lg leading-relaxed">
              Proven engineering trajectory scaling resilient web architectures, modern interfaces,
              and cloud services.
            </p>
          </div>

          <div className="flex items-center justify-center md:justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleSortOrder}
              aria-label={`Sort experience: currently ${sortOrder === "desc" ? "newest first" : "oldest first"}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface-container-lowest/85 backdrop-blur-md border border-outline-variant/40 text-xs font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/50 transition-all shadow-xs cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              {sortOrder === "desc" ? "Newest first" : "Oldest first"}
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-medium shadow-sm hover:scale-[1.02] transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Experience
              </button>
            )}
          </div>
        </m.div>

        {deleteError && (
          <div
            role="alert"
            className="max-w-5xl mx-auto w-full px-4 py-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium"
          >
            {deleteError}
          </div>
        )}

        {/* Timeline Wrapper */}
        <div className="relative w-full pt-4">
          {loading.experiences ? (
            <ExperienceSkeleton />
          ) : (
            <div className="relative w-full max-w-5xl mx-auto py-4">
              <div
                ref={containerRef}
                style={{
                  maxHeight:
                    isExpanded || sortedExperiences.length <= 1 ? expandedMaxHeight : 380,
                }}
                className="relative w-full overflow-hidden transition-[max-height] duration-500 ease-out"
              >
                {/* Center Vertical Line */}
                <m.div
                  initial={{ scaleY: 0, opacity: 0 }}
                  animate={
                    isTimelineInView ? { scaleY: 1, opacity: 1 } : { scaleY: 0, opacity: 0 }
                  }
                  transition={{ duration: 0.8, ease: MOTION_EASE }}
                  className="absolute left-4 md:left-1/2 top-4 bottom-4 w-[2px] -translate-x-1/2 bg-outline-variant/40 origin-top hidden md:block z-0"
                />

                {/* Curved Dashed SVG Path */}
                <m.svg
                  initial={{ opacity: 0 }}
                  animate={isTimelineInView ? { opacity: 1 } : { opacity: 0 }}
                  transition={{ duration: 0.9, delay: 0.15, ease: MOTION_EASE }}
                  className="hidden md:block absolute top-0 left-0 w-full h-[calc(100%-3rem)] pointer-events-none z-0 overflow-visible text-on-surface"
                  preserveAspectRatio="none"
                  viewBox="0 0 1000 1200"
                >
                  <path
                    d="M500,60 C500,160 270,140 270,230 C270,320 500,320 500,410 C500,500 730,480 730,570 C730,660 500,660 500,750 C500,840 270,820 270,910 C270,1000 500,1000 500,1090 C500,1150 680,1140 720,1165"
                    fill="none"
                    stroke="currentColor"
                    strokeDasharray="6 6"
                    strokeWidth="2.5"
                    className="opacity-35"
                  />
                </m.svg>

                {/* Experience Cards */}
                <div className="flex flex-col gap-12 md:gap-16 relative z-10 py-4 px-1">
                  {sortedExperiences.map((exp, idx) => (
                    <ExperienceTimelineRow
                      key={exp.id}
                      exp={exp}
                      idx={idx}
                      isAdmin={isAdmin}
                      isVisible={isTimelineInView}
                      clientNow={clientNow}
                      onDelete={handleDelete}
                    />
                  ))}

                  {sortedExperiences.length === 0 && (
                    <div className="text-center py-12 text-sm text-on-surface-variant">
                      No work experience entries yet.
                    </div>
                  )}
                </div>
              </div>

              {/* Collapse Gradient Overlay */}
              {sortedExperiences.length > 1 && (
                <>
                  <div
                    className={`pointer-events-none absolute bottom-0 left-0 right-0 h-64 bg-gradient-to-t from-background via-background/90 to-transparent transition-opacity duration-500 z-20 ${
                      isExpanded ? "opacity-0" : "opacity-100"
                    }`}
                  />

                  {/* Expand / Collapse Pill Button */}
                  <div className="relative z-30 flex justify-center -mt-6">
                    <button
                      type="button"
                      onClick={handleToggle}
                      aria-expanded={isExpanded}
                      className="px-6 py-3 rounded-full bg-surface-container-lowest/90 backdrop-blur-md text-on-surface border border-outline-variant/50 text-[14px] font-medium transition-all duration-300 hover:bg-surface-variant/50 hover:scale-[1.02] shadow-[0_8px_32px_rgba(0,0,0,0.08)] flex items-center gap-2 cursor-pointer"
                    >
                      <span className="font-medium tracking-tight">
                        {isExpanded ? "Show less" : "See more"}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                      ) : (
                        <ChevronDown className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {isAddModalOpen && (
        <AddExperienceModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
        />
      )}
    </section>
  );
}
