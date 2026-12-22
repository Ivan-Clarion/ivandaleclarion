"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { m } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  Check,
  FileText,
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import portraitImage from "../../public/images/ivan-portrait.png";
import { PROFILE, type EducationItem } from "@/data/portfolio";
import { useAuth } from "@/context/AuthContext";
import {
  useCoreStack,
  useCvFile,
  useEducation,
  usePortfolioActions,
  usePortfolioLoading,
} from "@/context/PortfolioContext";
import { formatSchoolYearRange, sortEducationHistory } from "@/lib/educationUtils";
import { EducationSkeleton, TechStackSkeleton } from "./Skeletons";

const CvPreviewModal = dynamic(
  () => import("./CvPreviewModal").then((mod) => mod.CvPreviewModal),
  { ssr: false }
);
const ReplaceCvModal = dynamic(
  () => import("./ReplaceCvModal").then((mod) => mod.ReplaceCvModal),
  { ssr: false }
);
const AddTechStackModal = dynamic(
  () => import("./AddTechStackModal").then((mod) => mod.AddTechStackModal),
  { ssr: false }
);
const EducationModal = dynamic(
  () => import("./EducationModal").then((mod) => mod.EducationModal),
  { ssr: false }
);
const AddEducationModal = dynamic(
  () => import("./AddEducationModal").then((mod) => mod.AddEducationModal),
  { ssr: false }
);

export function HeroSection() {
  const { isAdmin } = useAuth();
  const cvFile = useCvFile();
  const coreStack = useCoreStack();
  const education = useEducation();
  const loading = usePortfolioLoading();
  const { removeTechStackItem } = usePortfolioActions();

  const [isCvModalOpen, setIsCvModalOpen] = useState(false);
  const [isCvPreviewOpen, setIsCvPreviewOpen] = useState(false);
  const [isAddStackOpen, setIsAddStackOpen] = useState(false);
  const [isSelectDeleteMode, setIsSelectDeleteMode] = useState(false);
  const [isEducationModalOpen, setIsEducationModalOpen] = useState(false);
  const [isAddEducationOpen, setIsAddEducationOpen] = useState(false);
  const [editingEducation, setEditingEducation] = useState<EducationItem | null>(null);
  const [cvNotice, setCvNotice] = useState<string | null>(null);
  const [animateAccents, setAnimateAccents] = useState(false);
  const cvNoticeTimerRef = useRef<number | null>(null);

  const latestEducation = useMemo(
    () => sortEducationHistory(education)[0] ?? null,
    [education]
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(min-width: 768px) and (prefers-reduced-motion: no-preference)"
    );
    const update = () => setAnimateAccents(mediaQuery.matches);
    update();
    mediaQuery.addEventListener("change", update);
    return () => mediaQuery.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    return () => {
      if (cvNoticeTimerRef.current) {
        window.clearTimeout(cvNoticeTimerRef.current);
      }
    };
  }, []);

  const showCvNotice = (message: string) => {
    setCvNotice(message);
    if (cvNoticeTimerRef.current) window.clearTimeout(cvNoticeTimerRef.current);
    cvNoticeTimerRef.current = window.setTimeout(() => setCvNotice(null), 2600);
  };

  const handleViewCv = () => {
    if (!cvFile.url) {
      if (isAdmin) {
        setIsCvModalOpen(true);
      } else {
        showCvNotice("CV not uploaded yet");
      }
      return;
    }

    setIsCvPreviewOpen(true);
  };

  const selectDeleteActive = isAdmin && isSelectDeleteMode;

  return (
    <section id="about-me" className="relative w-full overflow-hidden scroll-mt-24">
      {/* Ambient subtle monochrome blobs — lightweight radial gradients on mobile, blurred blobs on md+ */}
      <div className="md:hidden absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[300px] bg-[radial-gradient(closest-side,var(--surface-variant),transparent)] rounded-full pointer-events-none opacity-45" />
      <div className="md:hidden absolute bottom-10 -left-20 w-72 h-72 bg-[radial-gradient(closest-side,var(--surface-container-highest),transparent)] rounded-full pointer-events-none opacity-40" />
      <div className="hidden md:block absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[360px] bg-gradient-to-b from-surface-variant/40 to-transparent blur-3xl rounded-full pointer-events-none opacity-70" />
      <div className="hidden md:block absolute top-1/3 -right-24 w-96 h-96 bg-surface-container-high/50 blur-[90px] rounded-full pointer-events-none" />
      <div className="hidden md:block absolute bottom-10 -left-20 w-80 h-80 bg-surface-container-highest/40 blur-[80px] rounded-full pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-6 md:px-12 pt-16 md:pt-24 pb-20 z-10">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-16">
          {/* Left Column — immediately visible on SSR paint for optimal LCP */}
          <div className="flex-1 flex flex-col items-start max-w-2xl">
            <h1 className="font-headline text-4xl sm:text-5xl lg:text-[54px] font-bold text-on-surface tracking-tight leading-[1.12] mb-6">
              {PROFILE.headline}
            </h1>

            <p className="text-on-surface-variant text-lg md:text-xl leading-relaxed mb-8 max-w-xl">
              {PROFILE.bio}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-4 mb-12">
              <a
                href="#projects"
                className="px-8 py-3.5 rounded-full bg-primary text-on-primary text-[14px] font-medium tracking-[0.01em] transition-all duration-300 hover:scale-[1.02] shadow-[0_8px_24px_rgba(0,0,0,0.15)] flex items-center gap-2 group"
              >
                View Projects
                <ArrowRight className="w-[18px] h-[18px] transition-transform duration-300 group-hover:translate-x-0.5" />
              </a>

              <div className="relative inline-flex items-center">
                <button
                  type="button"
                  onClick={handleViewCv}
                  title={
                    cvFile.url
                      ? `View ${cvFile.name}`
                      : isAdmin
                        ? "Upload CV file"
                        : "CV not uploaded yet"
                  }
                  className="px-8 py-3.5 rounded-full bg-surface-container-lowest/95 md:bg-surface-container-lowest/80 md:backdrop-blur-md text-on-surface border border-outline-variant/40 text-[14px] font-medium tracking-[0.01em] transition-all duration-300 hover:bg-surface-variant/50 hover:scale-[1.02] shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <FileText className="w-[18px] h-[18px]" />
                  {cvNotice ? cvNotice : "View CV"}
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setIsCvModalOpen(true)}
                    aria-label="Replace CV file"
                    title="Replace CV file"
                    className="absolute -top-2 -right-2 z-20 w-7 h-7 rounded-full bg-primary text-on-primary border-2 border-background shadow-md flex items-center justify-center hover:scale-110 transition-transform cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Core Technologies & Stack */}
            <div className="flex flex-col gap-3 w-full border-t border-outline-variant/30 pt-6">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-on-surface-variant">
                  Core Technologies &amp; Stack
                </span>

                {isAdmin && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddStackOpen(true)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary text-on-primary text-[11px] font-medium shadow-xs hover:scale-[1.02] transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsSelectDeleteMode((prev) => !prev)}
                      aria-pressed={selectDeleteActive}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer ${
                        selectDeleteActive
                          ? "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/40"
                          : "bg-surface-container-lowest/80 text-on-surface-variant hover:text-on-surface border-outline-variant/40 hover:bg-surface-variant/50"
                      }`}
                    >
                      {selectDeleteActive ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Done
                        </>
                      ) : (
                        <>
                          <Trash2 className="w-3.5 h-3.5" />
                          Select Delete
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="w-full">
                {loading.coreStack ? (
                  <TechStackSkeleton />
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {coreStack.map((tech) =>
                      selectDeleteActive ? (
                        <button
                          key={tech}
                          type="button"
                          onClick={() => void removeTechStackItem(tech)}
                          aria-label={`Delete ${tech}`}
                          title={`Click to delete ${tech}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-surface-container-lowest/95 md:bg-surface-container-lowest/90 md:backdrop-blur-sm border border-red-500/40 text-on-surface hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 text-[12px] font-medium tracking-[0.02em] transition-all cursor-pointer group"
                        >
                          <span>{tech}</span>
                          <span className="w-4 h-4 rounded-full bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center group-hover:bg-red-500 group-hover:text-white transition-colors">
                            <X className="w-3 h-3" />
                          </span>
                        </button>
                      ) : (
                        <span
                          key={tech}
                          className="px-3.5 py-1 rounded-full bg-surface-container-lowest/95 md:bg-surface-container-lowest/70 md:backdrop-blur-sm border border-outline-variant/30 text-on-surface text-[12px] font-medium tracking-[0.02em]"
                        >
                          {tech}
                        </span>
                      )
                    )}
                    {coreStack.length === 0 && (
                      <span className="text-xs text-on-surface-variant">
                        No technologies added yet.
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Educational Background (Latest Entry + View / Add Controls) */}
            <div className="flex flex-col gap-3 w-full border-t border-outline-variant/30 pt-6 mt-6">
              <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-on-surface-variant">
                Educational Background
              </span>

              {loading.education ? (
                <EducationSkeleton />
              ) : latestEducation ? (
                <div className="flex flex-col gap-2.5 p-4 rounded-2xl bg-surface-container-lowest/95 md:bg-surface-container-lowest/75 md:backdrop-blur-sm border border-outline-variant/35 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-surface-container-high text-on-surface border border-outline-variant/35 flex items-center justify-center shrink-0 mt-0.5">
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <h3 className="text-sm sm:text-[15px] font-bold text-on-surface tracking-tight leading-snug">
                          {latestEducation.schoolName}
                        </h3>
                        <p className="text-xs sm:text-sm font-medium text-on-surface-variant leading-snug">
                          {latestEducation.strandCourse}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                        latestEducation.status === "In-progress"
                          ? "bg-primary text-on-primary shadow-xs"
                          : "bg-surface-container-high text-on-surface border border-outline-variant/35"
                      }`}
                    >
                      {latestEducation.status === "In-progress" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-on-primary" />
                      )}
                      {latestEducation.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant pl-12">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {formatSchoolYearRange(
                        latestEducation.startYear,
                        latestEducation.endYear,
                        latestEducation.status
                      )}
                    </span>
                  </div>
                </div>
              ) : (
                <span className="text-xs text-on-surface-variant">
                  No educational background added yet.
                </span>
              )}

              {/* Action Row: View Education Background | Add Education */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 pt-1 w-full">
                <button
                  type="button"
                  onClick={() => setIsEducationModalOpen(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold shadow-sm hover:scale-[1.02] transition-all cursor-pointer"
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  View Education Background
                </button>

                {isAdmin && (
                  <>
                    <span
                      className="hidden sm:inline-block h-4 w-px bg-outline-variant/40"
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEducation(null);
                        setIsAddEducationOpen(true);
                      }}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1 px-4 py-2.5 rounded-full bg-surface-container-lowest/95 md:bg-surface-container-lowest/80 md:backdrop-blur-md border border-outline-variant/40 text-xs font-medium text-on-surface hover:bg-surface-variant/50 shadow-xs transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Education
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right Column — Portrait Card (immediately visible for optimal LCP) */}
          <div className="flex-1 flex justify-center items-center w-full max-w-lg lg:max-w-none relative py-8">
            <div className="relative w-[340px] h-[430px] sm:w-[400px] sm:h-[490px] flex items-center justify-center">
              {/* Geometric SVG Accents — static on mobile to keep compositor idle */}
              <m.svg
                animate={animateAccents ? { y: [0, -5, 0] } : undefined}
                transition={
                  animateAccents ? { duration: 5, repeat: Infinity, ease: "easeInOut" } : undefined
                }
                className="absolute -top-6 left-2 w-14 h-8 text-on-surface/40 pointer-events-none stroke-current fill-none stroke-[2.5]"
                viewBox="0 0 56 32"
              >
                <path d="M2,24 L14,8 L26,24 L38,8 L50,24" />
              </m.svg>

              <m.svg
                animate={animateAccents ? { rotate: [0, 8, 0] } : undefined}
                transition={
                  animateAccents ? { duration: 7, repeat: Infinity, ease: "easeInOut" } : undefined
                }
                className="absolute top-2 right-4 w-10 h-10 text-on-surface/35 pointer-events-none stroke-current fill-none stroke-[2]"
                viewBox="0 0 36 36"
              >
                <circle cx="18" cy="18" r="13" />
                <circle cx="24" cy="14" r="8" />
              </m.svg>

              <m.svg
                animate={animateAccents ? { y: [0, 6, 0] } : undefined}
                transition={
                  animateAccents ? { duration: 6, repeat: Infinity, ease: "easeInOut" } : undefined
                }
                className="absolute bottom-8 left-0 w-16 h-16 text-on-surface/40 pointer-events-none stroke-current fill-none stroke-[2]"
                viewBox="0 0 48 48"
              >
                <polygon points="6,40 42,24 6,8" />
                <polygon points="12,36 36,24 12,14" />
              </m.svg>

              <div className="absolute bottom-4 right-4 text-on-surface/40 pointer-events-none text-2xl font-light leading-none select-none">
                +
              </div>

              {/* Back Tilted Glass Frame */}
              <div className="absolute w-[290px] h-[370px] sm:w-[340px] sm:h-[430px] rounded-[2.5rem] border-2 border-outline-variant/50 -rotate-12 bg-surface-container-high/45 md:bg-surface-container-high/30 md:backdrop-blur-sm transition-transform duration-500 hover:-rotate-6" />

              {/* Front Portrait Frame */}
              <div className="relative w-[280px] h-[360px] sm:w-[330px] sm:h-[420px] rounded-[2.2rem] bg-gradient-to-tr from-surface-container-highest via-surface-container to-surface-container-low border border-outline-variant/40 shadow-lg md:shadow-[0_20px_50px_rgba(0,0,0,0.12)] overflow-hidden -rotate-4 transition-transform duration-500 hover:rotate-0 flex items-end justify-center group">
                <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest/80 via-transparent to-transparent z-10 pointer-events-none" />
                <Image
                  src={portraitImage}
                  alt={PROFILE.name}
                  fill
                  preload
                  sizes="(max-width: 640px) 280px, 330px"
                  className="object-cover object-top md:transition-transform md:duration-500 md:group-hover:scale-105 md:contrast-125"
                />
                <div className="absolute bottom-3 left-4 right-4 z-20 flex items-center justify-between p-2.5 px-3 rounded-full bg-surface-container-lowest/95 md:bg-surface-container-lowest/85 md:backdrop-blur-md border border-outline-variant/30 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    <span className="text-xs font-semibold tracking-tight text-on-surface">
                      {PROFILE.name}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals — loaded on demand */}
      {isCvPreviewOpen && (
        <CvPreviewModal
          isOpen={isCvPreviewOpen}
          cvFile={cvFile}
          onClose={() => setIsCvPreviewOpen(false)}
        />
      )}
      {isCvModalOpen && (
        <ReplaceCvModal isOpen={isCvModalOpen} onClose={() => setIsCvModalOpen(false)} />
      )}
      {isAddStackOpen && (
        <AddTechStackModal isOpen={isAddStackOpen} onClose={() => setIsAddStackOpen(false)} />
      )}
      {isEducationModalOpen && (
        <EducationModal
          isOpen={isEducationModalOpen}
          onClose={() => setIsEducationModalOpen(false)}
          onAdd={
            isAdmin
              ? () => {
                  setIsEducationModalOpen(false);
                  setEditingEducation(null);
                  setIsAddEducationOpen(true);
                }
              : undefined
          }
          onEdit={
            isAdmin
              ? (item) => {
                  setIsEducationModalOpen(false);
                  setEditingEducation(item);
                  setIsAddEducationOpen(true);
                }
              : undefined
          }
        />
      )}
      {isAddEducationOpen && (
        <AddEducationModal
          isOpen={isAddEducationOpen}
          initialEducation={editingEducation}
          onClose={() => {
            setIsAddEducationOpen(false);
            setEditingEducation(null);
          }}
        />
      )}
    </section>
  );
}
