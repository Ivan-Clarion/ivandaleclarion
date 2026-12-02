"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useInView } from "framer-motion";
import { ArrowRight, Check, Download, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { PROFILE } from "@/data/portfolio";
import { useAuth } from "@/context/AuthContext";
import {
  useCoreStack,
  useCvFile,
  usePortfolioActions,
  usePortfolioLoading,
} from "@/context/PortfolioContext";
import {
  MOTION_EASE,
  VIEWPORT_SOME,
  fadeUpVariants,
  fastStaggerContainerVariants,
  pillItemVariants,
  staggerContainerVariants,
} from "@/lib/motion";
import { AddTechStackModal } from "./AddTechStackModal";
import { ReplaceCvModal } from "./ReplaceCvModal";
import { TechStackSkeleton } from "./Skeletons";

export function HeroSection() {
  const { isAdmin } = useAuth();
  const cvFile = useCvFile();
  const coreStack = useCoreStack();
  const loading = usePortfolioLoading();
  const { removeTechStackItem } = usePortfolioActions();

  const [isCvModalOpen, setIsCvModalOpen] = useState(false);
  const [isAddStackOpen, setIsAddStackOpen] = useState(false);
  const [isSelectDeleteMode, setIsSelectDeleteMode] = useState(false);
  const [isDownloadingCv, setIsDownloadingCv] = useState(false);
  const [cvNotice, setCvNotice] = useState<string | null>(null);
  const cvNoticeTimerRef = useRef<number | null>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const isStackInView = useInView(stackRef, VIEWPORT_SOME);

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

  const handleDownloadCv = async () => {
    if (isDownloadingCv) return;

    if (!cvFile.url) {
      if (isAdmin) {
        setIsCvModalOpen(true);
      } else {
        showCvNotice("CV not uploaded yet");
      }
      return;
    }

    const filename = cvFile.name || "Ivan-Dale-Clarion-CV.pdf";
    setIsDownloadingCv(true);
    try {
      const response = await fetch(cvFile.url, { mode: "cors" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch {
      // Fallback for cross-origin download via Supabase Storage's ?download attachment header
      const separator = cvFile.url.includes("?") ? "&" : "?";
      const downloadUrl = `${cvFile.url}${separator}download=${encodeURIComponent(filename)}`;
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = filename;
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setIsDownloadingCv(false);
    }
  };

  const selectDeleteActive = isAdmin && isSelectDeleteMode;

  return (
    <section id="about-me" className="relative w-full overflow-hidden scroll-mt-24">
      {/* Ambient subtle monochrome blobs */}
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[360px] bg-gradient-to-b from-surface-variant/40 to-transparent blur-3xl rounded-full pointer-events-none opacity-70" />
      <div className="absolute top-1/3 -right-24 w-96 h-96 bg-surface-container-high/50 blur-[90px] rounded-full pointer-events-none" />
      <div className="absolute bottom-10 -left-20 w-80 h-80 bg-surface-container-highest/40 blur-[80px] rounded-full pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-6 md:px-12 pt-16 md:pt-24 pb-20 z-10">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-16">
          {/* Left Column */}
          <motion.div
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_SOME}
            className="flex-1 flex flex-col items-start max-w-2xl"
          >
            <motion.h1
              variants={fadeUpVariants}
              className="font-headline text-4xl sm:text-5xl lg:text-[54px] font-bold text-on-surface tracking-tight leading-[1.12] mb-6"
            >
              {PROFILE.headline}
            </motion.h1>

            <motion.p
              variants={fadeUpVariants}
              className="text-on-surface-variant text-lg md:text-xl leading-relaxed mb-8 max-w-xl"
            >
              {PROFILE.bio}
            </motion.p>

            {/* Primary & Secondary CTAs */}
            <motion.div
              variants={fadeUpVariants}
              className="flex flex-wrap items-center gap-4 mb-12"
            >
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
                  onClick={() => void handleDownloadCv()}
                  disabled={isDownloadingCv}
                  title={
                    cvFile.url
                      ? `Download ${cvFile.name}`
                      : isAdmin
                        ? "Upload CV file"
                        : "CV not uploaded yet"
                  }
                  className="px-8 py-3.5 rounded-full bg-surface-container-lowest/80 backdrop-blur-md text-on-surface border border-outline-variant/40 text-[14px] font-medium tracking-[0.01em] transition-all duration-300 hover:bg-surface-variant/50 hover:scale-[1.02] disabled:opacity-60 shadow-sm flex items-center gap-2 cursor-pointer disabled:cursor-wait"
                >
                  {isDownloadingCv ? (
                    <Loader2 className="w-[18px] h-[18px] animate-spin" />
                  ) : (
                    <Download className="w-[18px] h-[18px]" />
                  )}
                  {isDownloadingCv
                    ? "Downloading..."
                    : cvNotice
                      ? cvNotice
                      : "Download CV"}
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
            </motion.div>

            {/* Core Technologies & Stack */}
            <motion.div
              variants={fadeUpVariants}
              className="flex flex-col gap-3 w-full border-t border-outline-variant/30 pt-6"
            >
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

              <div ref={stackRef} className="w-full">
              {loading.coreStack ? (
                <TechStackSkeleton />
              ) : (
                <motion.div
                  variants={fastStaggerContainerVariants}
                  initial="hidden"
                  animate={isStackInView ? "visible" : "hidden"}
                  className="flex flex-wrap items-center gap-2"
                >
                  {coreStack.map((tech) =>
                    selectDeleteActive ? (
                      <motion.button
                        key={tech}
                        variants={pillItemVariants}
                        type="button"
                        onClick={() => void removeTechStackItem(tech)}
                        aria-label={`Delete ${tech}`}
                        title={`Click to delete ${tech}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-surface-container-lowest/90 backdrop-blur-sm border border-red-500/40 text-on-surface hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 text-[12px] font-medium tracking-[0.02em] transition-all cursor-pointer group"
                      >
                        <span>{tech}</span>
                        <span className="w-4 h-4 rounded-full bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center group-hover:bg-red-500 group-hover:text-white transition-colors">
                          <X className="w-3 h-3" />
                        </span>
                      </motion.button>
                    ) : (
                      <motion.span
                        key={tech}
                        variants={pillItemVariants}
                        className="px-3.5 py-1 rounded-full bg-surface-container-lowest/70 backdrop-blur-sm border border-outline-variant/30 text-on-surface text-[12px] font-medium tracking-[0.02em]"
                      >
                        {tech}
                      </motion.span>
                    )
                  )}
                  {coreStack.length === 0 && (
                    <span className="text-xs text-on-surface-variant">
                      No technologies added yet.
                    </span>
                  )}
                </motion.div>
              )}
              </div>
            </motion.div>
          </motion.div>

          {/* Right Column — Portrait Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 28 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={VIEWPORT_SOME}
            transition={{ duration: 0.7, delay: 0.14, ease: MOTION_EASE }}
            className="flex-1 flex justify-center items-center w-full max-w-lg lg:max-w-none relative py-8"
          >
            <div className="relative w-[340px] h-[430px] sm:w-[400px] sm:h-[490px] flex items-center justify-center">
              {/* Geometric SVG Accents */}
              <motion.svg
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-6 left-2 w-14 h-8 text-on-surface/40 pointer-events-none stroke-current fill-none stroke-[2.5]"
                viewBox="0 0 56 32"
              >
                <path d="M2,24 L14,8 L26,24 L38,8 L50,24" />
              </motion.svg>

              <motion.svg
                animate={{ rotate: [0, 8, 0] }}
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-2 right-4 w-10 h-10 text-on-surface/35 pointer-events-none stroke-current fill-none stroke-[2]"
                viewBox="0 0 36 36"
              >
                <circle cx="18" cy="18" r="13" />
                <circle cx="24" cy="14" r="8" />
              </motion.svg>

              <motion.svg
                animate={{ y: [0, 6, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                className="absolute bottom-8 left-0 w-16 h-16 text-on-surface/40 pointer-events-none stroke-current fill-none stroke-[2]"
                viewBox="0 0 48 48"
              >
                <polygon points="6,40 42,24 6,8" />
                <polygon points="12,36 36,24 12,14" />
              </motion.svg>

              <div className="absolute bottom-4 right-4 text-on-surface/40 pointer-events-none text-2xl font-light leading-none select-none">
                +
              </div>

              {/* Back Tilted Glass Frame */}
              <div className="absolute w-[290px] h-[370px] sm:w-[340px] sm:h-[430px] rounded-[2.5rem] border-2 border-outline-variant/50 -rotate-12 bg-surface-container-high/30 backdrop-blur-sm transition-transform duration-500 hover:-rotate-6" />

              {/* Front Portrait Frame */}
              <div className="relative w-[280px] h-[360px] sm:w-[330px] sm:h-[420px] rounded-[2.2rem] bg-gradient-to-tr from-surface-container-highest via-surface-container to-surface-container-low border border-outline-variant/40 shadow-[0_20px_50px_rgba(0,0,0,0.12)] overflow-hidden -rotate-4 transition-transform duration-500 hover:rotate-0 flex items-end justify-center group">
                <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest/80 via-transparent to-transparent z-10 pointer-events-none" />
                <Image
                  src={PROFILE.portraitSrc}
                  alt={PROFILE.name}
                  fill
                  priority
                  sizes="(max-width: 640px) 280px, 330px"
                  className="object-cover object-top transition-transform duration-500 group-hover:scale-105 contrast-125"
                />
                <div className="absolute bottom-3 left-4 right-4 z-20 flex items-center justify-between p-2.5 px-3 rounded-full bg-surface-container-lowest/85 backdrop-blur-md border border-outline-variant/30 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    <span className="text-xs font-semibold tracking-tight text-on-surface">
                      {PROFILE.name}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Modals */}
      <ReplaceCvModal isOpen={isCvModalOpen} onClose={() => setIsCvModalOpen(false)} />
      <AddTechStackModal isOpen={isAddStackOpen} onClose={() => setIsAddStackOpen(false)} />
    </section>
  );
}
