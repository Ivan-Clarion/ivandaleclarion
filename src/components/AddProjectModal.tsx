"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  Calendar,
  Camera,
  ChevronDown,
  Globe,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";
import { AVAILABLE_ICONS, type IconKey, type ProjectItem } from "@/data/portfolio";
import { useAuth } from "@/context/AuthContext";
import { usePortfolioActions } from "@/context/PortfolioContext";
import { formatShortMonthYear, getCurrentYearMonth } from "@/lib/experienceUtils";
import {
  compressImageDataUrl,
  compressImageFile,
  formatFileSize,
} from "@/lib/imageCompression";
import { FloatingModal } from "./FloatingModal";
import { MonthYearPickerCard } from "./MonthYearPickerCard";
import { PortfolioIcon } from "./PortfolioIcon";

interface AddProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProject?: ProjectItem | null;
  onSaved?: (saved: ProjectItem) => void;
}

function isLikelyPublicUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!/^https?:\/\/[^\s]+\.[^\s]{2,}/i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      parsed.hostname !== "localhost" &&
      !parsed.hostname.startsWith("127.")
    );
  } catch {
    return false;
  }
}

export function AddProjectModal({
  isOpen,
  onClose,
  initialProject = null,
  onSaved,
}: AddProjectModalProps) {
  const isEditing = initialProject !== null;

  return (
    <FloatingModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel={isEditing ? "Edit featured project" : "Add featured project"}
      maxWidthClassName="max-w-2xl"
    >
      <div className="p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-col gap-1 pr-8">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
            Featured Projects
          </span>
          <h2 className="font-headline text-2xl font-bold text-on-surface tracking-tight">
            {isEditing ? "Edit Featured Project" : "Add Featured Project"}
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            {isEditing
              ? "Update project details, tech stack, links, or re-capture / upload a new preview snapshot."
              : "Paste a live Visit URL to automatically crawl and capture a website snapshot preview, or upload an image manually."}
          </p>
        </div>

        {isOpen && (
          <AddProjectForm
            key={initialProject?.id ?? "new"}
            initialProject={initialProject}
            onClose={onClose}
            onSaved={onSaved}
          />
        )}
      </div>
    </FloatingModal>
  );
}

function AddProjectForm({
  initialProject,
  onClose,
  onSaved,
}: {
  initialProject: ProjectItem | null;
  onClose: () => void;
  onSaved?: (saved: ProjectItem) => void;
}) {
  const isEditing = initialProject !== null;
  const { accessToken, getFreshAccessToken } = useAuth();
  const { addProject, updateProject } = usePortfolioActions();
  const [currentYm] = useState(() => getCurrentYearMonth());
  const [title, setTitle] = useState(initialProject?.title ?? "");
  const [issuedMonth, setIssuedMonth] = useState(
    () => initialProject?.issuedMonth || currentYm
  );
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [details, setDetails] = useState(initialProject?.details ?? "");
  const [techInput, setTechInput] = useState("");
  const [techStack, setTechStack] = useState<string[]>(initialProject?.techStack ?? []);
  const [liveUrl, setLiveUrl] = useState(
    initialProject?.liveUrl && initialProject.liveUrl !== "https://example.com"
      ? initialProject.liveUrl
      : ""
  );
  const [githubUrl, setGithubUrl] = useState(
    initialProject?.githubUrl && initialProject.githubUrl !== "https://github.com"
      ? initialProject.githubUrl
      : ""
  );
  const [icon, setIcon] = useState<IconKey>(initialProject?.icon ?? "code2");
  const [imagePreview, setImagePreview] = useState<string | undefined>(initialProject?.image);
  const [imageSizeLabel, setImageSizeLabel] = useState<string | null>(null);
  const [snapshotSource, setSnapshotSource] = useState<"url" | "upload" | null>(() => {
    if (!initialProject?.image) return null;
    return initialProject.snapshotSource === "auto_capture" ? "url" : "upload";
  });
  const [isCapturing, setIsCapturing] = useState(false);
  const [isCompressingUpload, setIsCompressingUpload] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const lastCrawledUrlRef = useRef<string>(
    initialProject?.liveUrl && initialProject.liveUrl !== "https://example.com"
      ? initialProject.liveUrl.trim()
      : ""
  );
  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isBusyImage = isCapturing || isCompressingUpload;

  const captureWebsiteSnapshot = useCallback(async (targetUrl: string) => {
    const trimmed = targetUrl.trim();
    if (!isLikelyPublicUrl(trimmed)) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsCapturing(true);
    setCaptureError(null);
    lastCrawledUrlRef.current = trimmed;

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const freshToken = (await getFreshAccessToken()) ?? accessToken;
      if (freshToken) {
        headers.Authorization = `Bearer ${freshToken}`;
      }

      const response = await fetch("/api/snapshot", {
        method: "POST",
        headers,
        body: JSON.stringify({ url: trimmed }),
        signal: controller.signal,
      });

      const data = (await response.json()) as { image?: string; error?: string };
      if (!response.ok || !data.image) {
        throw new Error(data.error || "Failed to capture website snapshot.");
      }

      const compressed = await compressImageDataUrl(data.image, {
        maxWidth: 1440,
        maxHeight: 1080,
        quality: 0.82,
        maxBytes: 350 * 1024,
      });
      if (controller.signal.aborted) return;

      setImagePreview(compressed.dataUrl);
      setImageSizeLabel(formatFileSize(compressed.bytes));
      setSnapshotSource("url");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      const message =
        err instanceof Error ? err.message : "Could not capture website snapshot.";
      setCaptureError(message);
    } finally {
      if (abortRef.current === controller) {
        setIsCapturing(false);
      }
    }
  }, [accessToken, getFreshAccessToken]);

  // Auto-crawl when user pastes or finishes typing a valid public Visit URL
  useEffect(() => {
    const trimmed = liveUrl.trim();
    if (!isLikelyPublicUrl(trimmed)) return;
    if (snapshotSource === "upload") return;
    if (trimmed === lastCrawledUrlRef.current) return;

    const timer = window.setTimeout(() => {
      void captureWebsiteSnapshot(trimmed);
    }, 850);

    return () => window.clearTimeout(timer);
  }, [liveUrl, snapshotSource, captureWebsiteSnapshot]);

  // Abort any in-flight capture on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    abortRef.current?.abort();
    setIsCapturing(false);
    setCaptureError(null);
    setIsCompressingUpload(true);

    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 1600,
        maxHeight: 1200,
        quality: 0.82,
        maxBytes: 400 * 1024,
      });
      setImagePreview(compressed.dataUrl);
      setImageSizeLabel(formatFileSize(compressed.bytes));
      setSnapshotSource("upload");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not optimize project image.";
      setCaptureError(`Failed to process image: ${message}`);
    } finally {
      setIsCompressingUpload(false);
    }
  };

  const clearPreview = () => {
    abortRef.current?.abort();
    setIsCapturing(false);
    setIsCompressingUpload(false);
    setImagePreview(undefined);
    setImageSizeLabel(null);
    setSnapshotSource(null);
    setCaptureError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const stageTech = () => {
    const trimmed = techInput.trim();
    if (!trimmed) return;
    if (!techStack.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setTechStack((prev) => [...prev, trimmed]);
    }
    setTechInput("");
  };

  const handleTechKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      stageTech();
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim() || !details.trim() || isBusyImage || isSaving) return;

    const pendingTech = techInput.trim();
    const finalStack =
      pendingTech && !techStack.some((t) => t.toLowerCase() === pendingTech.toLowerCase())
        ? [...techStack, pendingTech]
        : techStack;

    setIsSaving(true);
    setCaptureError(null);
    try {
      const payload = {
        title: title.trim(),
        details: details.trim(),
        issuedMonth,
        icon,
        image: imagePreview,
        snapshotSource: snapshotSource === "url" ? ("auto_capture" as const) : snapshotSource,
        techStack: finalStack.length > 0 ? finalStack : ["Next.js", "TypeScript"],
        liveUrl: liveUrl.trim() || "https://example.com",
        githubUrl: githubUrl.trim() || "https://github.com",
      };
      if (isEditing && initialProject) {
        const updated = await updateProject(initialProject.id, payload);
        onSaved?.(updated);
      } else {
        await addProject(payload);
      }
      onClose();
    } catch (err) {
      setCaptureError(err instanceof Error ? err.message : "Failed to save project.");
    } finally {
      setIsSaving(false);
    }
  };

  const canCaptureUrl = isLikelyPublicUrl(liveUrl);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Visit URL (triggers auto snapshot crawl) & GitHub URL */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="proj-live-url"
            className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
          >
            Visit URL (Auto-Snapshot)
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id="proj-live-url"
              type="url"
              value={liveUrl}
              onChange={(e) => {
                setLiveUrl(e.target.value);
                if (captureError) setCaptureError(null);
              }}
              placeholder="https://your-project.com"
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
            />
            <button
              type="button"
              onClick={() => void captureWebsiteSnapshot(liveUrl)}
              disabled={!canCaptureUrl || isCapturing}
              title="Crawl page & capture snapshot"
              aria-label="Capture website snapshot"
              className="px-3.5 py-2.5 rounded-2xl bg-primary text-on-primary text-xs font-medium flex items-center gap-1.5 shrink-0 hover:scale-[1.02] disabled:opacity-40 disabled:hover:scale-100 transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              {isCapturing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Camera className="w-3.5 h-3.5" />
              )}
              Capture
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="proj-github-url"
            className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
          >
            GitHub URL
          </label>
          <input
            id="proj-github-url"
            type="url"
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            placeholder="https://github.com/username/repo"
            className="w-full px-4 py-2.5 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
          />
        </div>
      </div>

      {/* Live Website Snapshot Image Preview */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            Website Snapshot Preview
          </span>
          {snapshotSource === "url" && canCaptureUrl && !isCapturing && (
            <button
              type="button"
              onClick={() => void captureWebsiteSnapshot(liveUrl)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Re-capture
            </button>
          )}
        </div>

        {captureError && (
          <div
            role="alert"
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{captureError}</span>
          </div>
        )}

        {isBusyImage ? (
          <div className="w-full aspect-[16/9] rounded-2xl border border-outline-variant/40 bg-surface-container-low/80 flex flex-col items-center justify-center gap-3 text-center p-6">
            <Loader2 className="w-6 h-6 text-on-surface animate-spin" />
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-on-surface">
                {isCompressingUpload
                  ? "Compressing project image..."
                  : "Crawling page & compressing snapshot..."}
              </span>
              <span className="text-xs text-on-surface-variant truncate max-w-sm">
                {isCompressingUpload
                  ? "Optimizing resolution and file size for fast loading"
                  : liveUrl.trim()}
              </span>
            </div>
          </div>
        ) : imagePreview ? (
          <div className="relative w-full aspect-[16/9] rounded-2xl overflow-hidden border border-outline-variant/40 bg-surface-container-low shadow-inner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imagePreview}
              alt="Project website snapshot preview"
              className="w-full h-full object-cover object-top"
            />
            {snapshotSource && (
              <span className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md text-white text-[11px] font-medium inline-flex items-center gap-1.5">
                {snapshotSource === "url" ? (
                  <Globe className="w-3 h-3" />
                ) : (
                  <ImagePlus className="w-3 h-3" />
                )}
                {snapshotSource === "url" ? "Live snapshot captured" : "Optimized image"}
                {imageSizeLabel ? ` • ${imageSizeLabel}` : ""}
              </span>
            )}
            <button
              type="button"
              onClick={clearPreview}
              aria-label="Remove snapshot image"
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-black transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <label
            htmlFor="proj-image-upload"
            className="flex flex-col items-center justify-center gap-1.5 p-5 rounded-2xl border-2 border-dashed border-outline-variant/60 hover:border-primary/60 bg-surface-container-low/50 hover:bg-surface-container-low transition-colors cursor-pointer text-center"
          >
            <ImagePlus className="w-5 h-5 text-on-surface-variant" />
            <span className="text-sm font-medium text-on-surface">
              Enter a Visit URL above to auto-capture, or click to upload an image
            </span>
            <span className="text-xs text-on-surface-variant">
              16:9 snapshot preview will appear here before saving
            </span>
            <input
              ref={fileInputRef}
              id="proj-image-upload"
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="sr-only"
            />
          </label>
        )}
      </div>

      {/* System Name & Issued Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="proj-title"
            className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
          >
            System Name
          </label>
          <input
            id="proj-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Emergency Dispatch Portal"
            className="w-full px-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            Issued Date
          </span>
          <button
            type="button"
            onClick={() => setIsDatePickerOpen((prev) => !prev)}
            aria-expanded={isDatePickerOpen}
            aria-label={`Select issued date, currently ${formatShortMonthYear(issuedMonth)}`}
            className={`w-full px-4 py-3 rounded-2xl bg-surface-container-low border text-sm text-on-surface flex items-center justify-between gap-2 transition-all cursor-pointer ${
              isDatePickerOpen
                ? "border-primary ring-2 ring-primary/15 shadow-xs"
                : "border-outline-variant/40 hover:border-primary/50"
            }`}
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <Calendar className="w-4 h-4 text-on-surface-variant" />
              {formatShortMonthYear(issuedMonth)}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-on-surface-variant transition-transform duration-200 ${
                isDatePickerOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {/* Custom Calendar Option Card with Year Picker Adjustment */}
      <AnimatePresence mode="wait">
        {isDatePickerOpen && (
          <MonthYearPickerCard
            key="proj-issued-picker"
            label="Select Issued Month & Year"
            value={issuedMonth}
            currentYearMonth={currentYm}
            onChange={(nextValue) => setIssuedMonth(nextValue)}
            onClose={() => setIsDatePickerOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Details */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="proj-details"
          className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
        >
          Details
        </label>
        <textarea
          id="proj-details"
          required
          rows={3}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Explain what the system solves, architecture highlights, and measurable outcomes..."
          className="w-full px-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors resize-none"
        />
      </div>

      {/* Tech Stack Single Input + Banner */}
      <div className="flex flex-col gap-2">
        <label
          htmlFor="proj-tech-input"
          className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
        >
          Tech Stack
        </label>
        <div className="flex items-center gap-2">
          <input
            id="proj-tech-input"
            type="text"
            value={techInput}
            onChange={(e) => setTechInput(e.target.value)}
            onKeyDown={handleTechKeyDown}
            placeholder="e.g. Next.js, Supabase, Tailwind CSS..."
            className="flex-1 px-4 py-2.5 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
          />
          <button
            type="button"
            onClick={stageTech}
            disabled={!techInput.trim()}
            className="px-4 py-2.5 rounded-2xl bg-surface-container-high hover:bg-primary text-on-surface hover:text-on-primary border border-outline-variant/40 text-sm font-medium transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-40 shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        </div>
        {techStack.length > 0 && (
          <div className="flex flex-wrap gap-1.5 p-3 rounded-2xl bg-surface-container-low/80 border border-outline-variant/30">
            {techStack.map((tech) => (
              <span
                key={tech}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest border border-outline-variant/40 text-xs font-medium text-on-surface"
              >
                {tech}
                <button
                  type="button"
                  onClick={() => setTechStack((prev) => prev.filter((item) => item !== tech))}
                  aria-label={`Remove ${tech}`}
                  className="text-on-surface-variant hover:text-on-surface cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Icon Selector */}
      <div className="flex flex-col gap-2 p-4 rounded-2xl bg-surface-container-low/70 border border-outline-variant/30">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
          Card Icon
        </span>
        <div className="flex flex-wrap gap-1.5">
          {AVAILABLE_ICONS.slice(0, 12).map((iconKey) => (
            <button
              key={iconKey}
              type="button"
              onClick={() => setIcon(iconKey)}
              aria-label={`Select ${iconKey} icon`}
              className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                icon === iconKey
                  ? "bg-primary text-on-primary border-primary shadow-xs"
                  : "bg-surface-container-lowest text-on-surface-variant border-outline-variant/40 hover:text-on-surface"
              }`}
            >
              <PortfolioIcon name={iconKey} className="w-4 h-4" />
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-outline-variant/30">
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2.5 rounded-full text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/50 transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isBusyImage || isSaving}
          className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-sm font-medium shadow-sm hover:scale-[1.02] disabled:opacity-40 transition-all cursor-pointer disabled:cursor-not-allowed inline-flex items-center gap-2"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : isBusyImage ? (
            isCompressingUpload ? "Compressing..." : "Capturing..."
          ) : isEditing ? (
            "Save Changes"
          ) : (
            "Add Project"
          )}
        </button>
      </div>
    </form>
  );
}
