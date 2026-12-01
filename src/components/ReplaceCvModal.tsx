"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, FileText, Loader2, Upload } from "lucide-react";
import { useCvFile, usePortfolioActions } from "@/context/PortfolioContext";
import { FloatingModal } from "./FloatingModal";

interface ReplaceCvModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ReplaceCvModal({ isOpen, onClose }: ReplaceCvModalProps) {
  const cvFile = useCvFile();
  const { replaceCvFile } = usePortfolioActions();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleClose = () => {
    if (isUploading) return;
    setSelectedFile(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    onClose();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedFile || isUploading) return;

    setIsUploading(true);
    setError(null);
    try {
      await replaceCvFile(selectedFile);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload CV file.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <FloatingModal
      isOpen={isOpen}
      onClose={handleClose}
      ariaLabel="Replace CV file"
      maxWidthClassName="max-w-lg"
    >
      <div className="p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-col gap-1 pr-8">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
            Resume / CV
          </span>
          <h2 className="font-headline text-2xl font-bold text-on-surface tracking-tight">
            Replace CV File
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Upload a new PDF or Word document to Supabase Storage to replace the current CV.
          </p>
        </div>

        {/* Current File Banner */}
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-surface-container-low/80 border border-outline-variant/30">
          <div className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center text-on-surface shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[11px] uppercase tracking-wider text-on-surface-variant font-medium block">
              Current File
            </span>
            <span className="text-sm font-semibold text-on-surface truncate block">
              {cvFile.name}
            </span>
            {(cvFile.size || cvFile.updatedAt) && (
              <span className="text-xs text-on-surface-variant block mt-0.5">
                {[formatBytes(cvFile.size), cvFile.updatedAt ? `Updated ${cvFile.updatedAt}` : ""]
                  .filter(Boolean)
                  .join(" • ")}
              </span>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Upload Dropzone */}
          <label
            htmlFor="cv-upload-input"
            className="flex flex-col items-center justify-center gap-3 p-8 rounded-[1.5rem] border-2 border-dashed border-outline-variant/60 hover:border-primary/60 bg-surface-container-low/40 hover:bg-surface-container-low transition-colors cursor-pointer text-center"
          >
            <div className="w-12 h-12 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface">
              {selectedFile ? (
                <CheckCircle2 className="w-6 h-6" />
              ) : (
                <Upload className="w-5 h-5" />
              )}
            </div>

            {selectedFile ? (
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-on-surface break-all">
                  {selectedFile.name}
                </span>
                <span className="text-xs text-on-surface-variant">
                  {formatBytes(selectedFile.size)} — click to choose a different file
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-on-surface">
                  Click to choose a replacement file
                </span>
                <span className="text-xs text-on-surface-variant">
                  PDF, DOC, or DOCX supported (up to 10 MB)
                </span>
              </div>
            )}

            <input
              ref={fileInputRef}
              id="cv-upload-input"
              type="file"
              accept=".pdf,.doc,.docx,application/pdf"
              disabled={isUploading}
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-outline-variant/30">
            <button
              type="button"
              onClick={handleClose}
              disabled={isUploading}
              className="px-5 py-2.5 rounded-full text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/50 transition-colors cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedFile || isUploading}
              className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-sm font-medium shadow-sm hover:scale-[1.02] disabled:opacity-40 disabled:hover:scale-100 transition-all cursor-pointer disabled:cursor-not-allowed inline-flex items-center gap-2"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                "Replace File"
              )}
            </button>
          </div>
        </form>
      </div>
    </FloatingModal>
  );
}
