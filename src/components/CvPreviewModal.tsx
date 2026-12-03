"use client";

import { useEffect, useState } from "react";
import { Download, FileText, Loader2 } from "lucide-react";
import type { CvFileInfo } from "@/data/portfolio";
import { FloatingModal } from "./FloatingModal";

interface CvPreviewModalProps {
  isOpen: boolean;
  cvFile: CvFileInfo;
  onClose: () => void;
}

type PreviewState =
  | { status: "loading"; pages: string[]; totalPages: number }
  | { status: "ready"; pages: string[] }
  | { status: "embed"; embedUrl: string }
  | { status: "error" };

type CachedPreview =
  | {
      cacheKey: string;
      fileUrl: string;
      kind: "pages";
      pages: string[];
      fileBlob: Blob;
    }
  | {
      cacheKey: string;
      fileUrl: string;
      kind: "embed";
      embedUrl: string;
      fileBlob?: Blob;
    };

// Single-entry in-memory cache for the active CV preview so reopening is instant
// while automatically revoking previous blob URLs whenever the CV file changes.
let activePreviewCache: CachedPreview | null = null;

function getViewportBucket(): "mobile" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  return window.innerWidth < 640 ? "mobile" : "desktop";
}

function getCacheKey(fileUrl: string): string {
  return `${fileUrl}::${getViewportBucket()}`;
}

function setPreviewCache(next: CachedPreview) {
  if (
    activePreviewCache &&
    activePreviewCache.kind === "pages" &&
    activePreviewCache.cacheKey !== next.cacheKey
  ) {
    activePreviewCache.pages.forEach((url) => {
      if (url.startsWith("blob:")) URL.revokeObjectURL(url);
    });
  }
  activePreviewCache = next;
}

function isLikelyPdf(
  name: string,
  url: string,
  contentType: string | null,
  bytes: ArrayBuffer
): boolean {
  if (contentType && contentType.toLowerCase().includes("pdf")) return true;
  const header = new Uint8Array(bytes.slice(0, 5));
  if (
    header.length === 5 &&
    header[0] === 0x25 && // %
    header[1] === 0x50 && // P
    header[2] === 0x44 && // D
    header[3] === 0x46 && // F
    header[4] === 0x2d    // -
  ) {
    return true;
  }
  const cleanUrl = url.split("?")[0]?.toLowerCase() ?? "";
  return name.toLowerCase().endsWith(".pdf") || cleanUrl.endsWith(".pdf");
}

function canvasToBlobUrl(canvas: HTMLCanvasElement): Promise<string> {
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(URL.createObjectURL(blob));
        } else {
          resolve(canvas.toDataURL("image/png"));
        }
      },
      "image/webp",
      0.92
    );
  });
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

function CvPreviewContent({ fileUrl, fileName }: { fileUrl: string; fileName: string }) {
  const [cacheKey] = useState(() => getCacheKey(fileUrl));
  const [preview, setPreview] = useState<PreviewState>(() => {
    if (activePreviewCache && activePreviewCache.cacheKey === cacheKey) {
      return activePreviewCache.kind === "pages"
        ? { status: "ready", pages: activePreviewCache.pages }
        : { status: "embed", embedUrl: activePreviewCache.embedUrl };
    }
    return { status: "loading", pages: [], totalPages: 0 };
  });
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    if (activePreviewCache && activePreviewCache.cacheKey === cacheKey) {
      return;
    }

    const abortController = new AbortController();
    const createdBlobUrls: string[] = [];
    let committedToCache = false;
    let cancelled = false;

    const renderPreview = async () => {
      try {
        const response = await fetch(fileUrl, {
          mode: "cors",
          signal: abortController.signal,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const contentType = response.headers.get("content-type");
        const arrayBuffer = await response.arrayBuffer();
        if (cancelled) return;

        const fileBlob = new Blob([arrayBuffer], {
          type: contentType || "application/pdf",
        });

        // Non-PDF files (e.g. DOC/DOCX) fall back to Google Docs embedded viewer
        if (!isLikelyPdf(fileName, fileUrl, contentType, arrayBuffer)) {
          const embedUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(fileUrl)}`;
          setPreviewCache({ cacheKey, fileUrl, kind: "embed", embedUrl, fileBlob });
          setPreview({ status: "embed", embedUrl });
          return;
        }

        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;

        try {
          const totalPages = pdf.numPages;
          if (totalPages === 0) {
            setPreview({ status: "error" });
            return;
          }

          const isMobile = window.innerWidth < 640;
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const targetWidth = isMobile
            ? Math.min(1100, Math.round(window.innerWidth * dpr))
            : 1400;

          const renderedPages: string[] = [];
          setPreview({ status: "loading", pages: [], totalPages });

          for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
            if (cancelled) break;

            const page = await pdf.getPage(pageNum);
            const baseViewport = page.getViewport({ scale: 1 });
            const scale = Math.min(2.2, Math.max(1, targetWidth / baseViewport.width));
            const viewport = page.getViewport({ scale });

            const canvas = document.createElement("canvas");
            canvas.width = Math.floor(viewport.width);
            canvas.height = Math.floor(viewport.height);

            const context = canvas.getContext("2d");
            if (!context) {
              throw new Error("Unable to initialize 2D canvas context.");
            }

            context.fillStyle = "#ffffff";
            context.fillRect(0, 0, canvas.width, canvas.height);

            await page.render({
              canvas,
              canvasContext: context,
              viewport,
            }).promise;

            const blobUrl = await canvasToBlobUrl(canvas);
            // Release canvas backing store immediately (important for mobile Safari memory)
            canvas.width = 0;
            canvas.height = 0;

            if (cancelled) {
              if (blobUrl.startsWith("blob:")) URL.revokeObjectURL(blobUrl);
              break;
            }

            if (blobUrl.startsWith("blob:")) {
              createdBlobUrls.push(blobUrl);
            }
            renderedPages.push(blobUrl);

            if (pageNum === totalPages) {
              const finalPages = [...renderedPages];
              setPreviewCache({
                cacheKey,
                fileUrl,
                kind: "pages",
                pages: finalPages,
                fileBlob,
              });
              committedToCache = true;
              setPreview({ status: "ready", pages: finalPages });
            } else {
              setPreview({ status: "loading", pages: [...renderedPages], totalPages });
            }
          }
        } finally {
          await loadingTask.destroy();
        }
      } catch {
        if (cancelled) return;
        // Fallback to embedded viewer if CORS fetch fails (not cached so retries work)
        const embedUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(fileUrl)}`;
        setPreview({ status: "embed", embedUrl });
      }
    };

    void renderPreview();

    return () => {
      cancelled = true;
      abortController.abort();
      if (!committedToCache) {
        createdBlobUrls.forEach((url) => URL.revokeObjectURL(url));
      }
    };
  }, [cacheKey, fileUrl, fileName]);

  const handleDownload = async () => {
    if (isDownloading) return;

    const filename = fileName || "Ivan-Dale-Clarion-CV.pdf";

    // Reuse the cached file blob when available for an instant download
    if (activePreviewCache?.fileUrl === fileUrl && activePreviewCache.fileBlob) {
      triggerBlobDownload(activePreviewCache.fileBlob, filename);
      return;
    }

    setIsDownloading(true);
    try {
      const response = await fetch(fileUrl, { mode: "cors" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      triggerBlobDownload(blob, filename);
    } catch {
      const separator = fileUrl.includes("?") ? "&" : "?";
      const downloadUrl = `${fileUrl}${separator}download=${encodeURIComponent(filename)}`;
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = filename;
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setIsDownloading(false);
    }
  };

  const renderedPages =
    preview.status === "ready" || preview.status === "loading" ? preview.pages : [];
  const isInitialLoading = preview.status === "loading" && renderedPages.length === 0;
  const isLoadingMorePages =
    preview.status === "loading" &&
    renderedPages.length > 0 &&
    renderedPages.length < preview.totalPages;

  return (
    <div className="flex flex-col min-h-0">
      {/* File Preview */}
      <div className="p-3 sm:p-5">
        <div className="w-full rounded-[1.5rem] border border-outline-variant/40 bg-surface-container-low/80 p-2.5 sm:p-4 flex flex-col gap-3 sm:gap-4 min-h-[55vh]">
          {isInitialLoading && (
            <div
              role="status"
              aria-label="Loading CV preview"
              className="w-full aspect-[1/1.414] rounded-xl bg-surface-container-lowest/90 border border-outline-variant/25 p-5 sm:p-8 flex flex-col gap-5 animate-pulse"
            >
              <div className="flex flex-col gap-2.5">
                <div className="h-6 w-48 max-w-[65%] rounded-full bg-surface-container-high/90" />
                <div className="h-3.5 w-36 max-w-[50%] rounded-full bg-surface-container-high/70" />
              </div>
              <div className="h-px w-full bg-outline-variant/30" />
              <div className="flex flex-col gap-2.5">
                <div className="h-3.5 w-full rounded-full bg-surface-container-high/80" />
                <div className="h-3.5 w-11/12 rounded-full bg-surface-container-high/80" />
                <div className="h-3.5 w-4/5 rounded-full bg-surface-container-high/70" />
              </div>
              <div className="flex flex-col gap-2.5 mt-2">
                <div className="h-4 w-32 rounded-full bg-surface-container-high/90" />
                <div className="h-3.5 w-full rounded-full bg-surface-container-high/75" />
                <div className="h-3.5 w-10/12 rounded-full bg-surface-container-high/75" />
                <div className="h-3.5 w-9/12 rounded-full bg-surface-container-high/70" />
              </div>
              <div className="flex flex-col gap-2.5 mt-2">
                <div className="h-4 w-28 rounded-full bg-surface-container-high/90" />
                <div className="h-3.5 w-full rounded-full bg-surface-container-high/75" />
                <div className="h-3.5 w-5/6 rounded-full bg-surface-container-high/70" />
              </div>
              <span className="sr-only">Loading CV preview...</span>
            </div>
          )}

          {renderedPages.map((pageUrl, idx) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={`${pageUrl}-${idx}`}
              src={pageUrl}
              alt={`${fileName || "CV"} — page ${idx + 1}`}
              className="w-full h-auto block rounded-xl bg-white border border-outline-variant/25 shadow-sm"
            />
          ))}

          {isLoadingMorePages && (
            <div
              aria-hidden="true"
              className="w-full aspect-[1/1.414] rounded-xl bg-surface-container-lowest/80 border border-outline-variant/25 animate-pulse"
            />
          )}

          {preview.status === "embed" && (
            <iframe
              src={preview.embedUrl}
              title={fileName || "CV preview"}
              className="w-full h-[68vh] sm:h-[72vh] rounded-xl bg-white border border-outline-variant/25"
            />
          )}

          {preview.status === "error" && (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 py-16 text-center text-on-surface-variant">
              <FileText className="w-10 h-10 opacity-60" />
              <p className="text-sm font-medium">Preview unavailable. Use the download button below.</p>
            </div>
          )}
        </div>
      </div>

      {/* Download Button */}
      <div className="sticky bottom-0 z-20 px-4 py-3.5 sm:px-6 sm:py-4 bg-surface-container-lowest/95 md:backdrop-blur-md border-t border-outline-variant/30 flex items-center justify-center sm:justify-end">
        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={isDownloading}
          className="w-full sm:w-auto px-7 py-3 rounded-full bg-primary text-on-primary text-sm font-medium tracking-[0.01em] shadow-[0_8px_24px_rgba(0,0,0,0.14)] hover:scale-[1.02] disabled:opacity-60 disabled:hover:scale-100 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-wait"
        >
          {isDownloading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          {isDownloading ? "Downloading..." : "Download CV"}
        </button>
      </div>
    </div>
  );
}

export function CvPreviewModal({ isOpen, cvFile, onClose }: CvPreviewModalProps) {
  return (
    <FloatingModal
      isOpen={isOpen && Boolean(cvFile.url)}
      onClose={onClose}
      ariaLabel="CV file preview"
      maxWidthClassName="max-w-3xl"
    >
      {isOpen && cvFile.url && (
        <CvPreviewContent key={cvFile.url} fileUrl={cvFile.url} fileName={cvFile.name} />
      )}
    </FloatingModal>
  );
}
