"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  AlertCircle,
  ImagePlus,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { PROFILE, type BusinessCardInfo } from "@/data/portfolio";
import { usePortfolioActions } from "@/context/PortfolioContext";
import { compressImageFile, formatFileSize } from "@/lib/imageCompression";
import { FloatingModal } from "./FloatingModal";

interface EditBusinessCardModalProps {
  isOpen: boolean;
  initialCard: BusinessCardInfo;
  defaultShareUrl: string;
  onSaved?: (updated: BusinessCardInfo) => void;
  onClose: () => void;
}

function EditBusinessCardForm({
  initialCard,
  defaultShareUrl,
  onSaved,
  onClose,
}: {
  initialCard: BusinessCardInfo;
  defaultShareUrl: string;
  onSaved?: (updated: BusinessCardInfo) => void;
  onClose: () => void;
}) {
  const { updateBusinessCard } = usePortfolioActions();
  const [avatarImage, setAvatarImage] = useState<string | null>(initialCard.avatarUrl);
  const [avatarMeta, setAvatarMeta] = useState<string | null>(null);
  const [jobTitle, setJobTitle] = useState(initialCard.jobTitle);
  const [companyName, setCompanyName] = useState(initialCard.companyName);
  const [qrUrl, setQrUrl] = useState(initialCard.qrUrl ?? "");
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setIsCompressing(true);
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 600,
        maxHeight: 600,
        quality: 0.84,
        maxBytes: 180 * 1024,
      });
      setAvatarImage(compressed.dataUrl);
      setAvatarMeta(`${file.name} • ${formatFileSize(compressed.bytes)}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not optimize profile picture."
      );
    } finally {
      setIsCompressing(false);
    }
  };

  const handleResetAvatar = () => {
    setAvatarImage(null);
    setAvatarMeta(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving || isCompressing) return;

    if (!jobTitle.trim()) {
      setError("Job Title is required.");
      return;
    }

    const trimmedQr = qrUrl.trim();
    if (trimmedQr && !/^https?:\/\//i.test(trimmedQr)) {
      setError("QR Code Link must start with https:// or http:// (or leave blank for default).");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      const updated = await updateBusinessCard({
        avatarImage,
        jobTitle: jobTitle.trim(),
        companyName: companyName.trim(),
        qrUrl: trimmedQr,
      });
      onSaved?.(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update business card.");
    } finally {
      setIsSaving(false);
    }
  };

  const previewSrc = avatarImage || PROFILE.portraitSrc;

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

      {/* Circular Profile Picture Editor */}
      <div className="flex items-center gap-4 p-4 rounded-2xl bg-surface-container-low/75 border border-outline-variant/35">
        <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-outline-variant/50 bg-surface-container-high shrink-0">
          {isCompressing ? (
            <div className="w-full h-full flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-on-surface-variant" />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewSrc}
              alt="Business card profile preview"
              className="w-full h-full object-cover object-top"
            />
          )}
        </div>

        <div className="flex flex-col gap-1.5 min-w-0 flex-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            Profile Picture
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="bc-avatar-upload"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary text-on-primary text-xs font-medium shadow-xs hover:scale-[1.02] transition-all cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              {isCompressing ? "Compressing..." : "Upload Photo"}
              <input
                ref={fileInputRef}
                id="bc-avatar-upload"
                type="file"
                accept="image/*"
                disabled={isCompressing || isSaving}
                onChange={handleAvatarChange}
                className="sr-only"
              />
            </label>

            {avatarImage && (
              <button
                type="button"
                onClick={handleResetAvatar}
                disabled={isCompressing || isSaving}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant/40 text-xs font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Use Default
              </button>
            )}
          </div>
          {avatarMeta && (
            <span className="text-[11px] text-on-surface-variant truncate">{avatarMeta}</span>
          )}
        </div>
      </div>

      {/* Separated Job Title & Company Name */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="bc-job-title"
            className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
          >
            Job Title
          </label>
          <input
            id="bc-job-title"
            type="text"
            required
            value={jobTitle}
            onChange={(e) => {
              setJobTitle(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. Full-Stack Software Engineer"
            className="w-full px-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="bc-company-name"
            className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
          >
            Company Name
          </label>
          <input
            id="bc-company-name"
            type="text"
            value={companyName}
            onChange={(e) => {
              setCompanyName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. PDRRMO Developers"
            className="w-full px-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
          />
        </div>
      </div>

      {/* Editable QR Code Link */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="bc-qr-url"
          className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
        >
          QR Code Link
        </label>
        <input
          id="bc-qr-url"
          type="url"
          value={qrUrl}
          onChange={(e) => {
            setQrUrl(e.target.value);
            if (error) setError(null);
          }}
          placeholder={defaultShareUrl}
          className="w-full px-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
        />
        <span className="text-[11px] text-on-surface-variant">
          Leave blank to automatically link to {defaultShareUrl}
        </span>
      </div>

      <p className="text-xs text-on-surface-variant bg-surface-container-low/60 border border-outline-variant/25 rounded-xl px-3.5 py-2.5 leading-relaxed">
        <strong>Auto-synced from database:</strong> Name, Latest School, Contact Number, and Email
        automatically reflect your saved Portfolio Profile, Education, and Contact records.
      </p>

      {/* Actions */}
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
          disabled={isSaving || isCompressing}
          className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-sm font-medium shadow-sm hover:scale-[1.02] disabled:opacity-40 transition-all cursor-pointer inline-flex items-center gap-2"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Business Card"
          )}
        </button>
      </div>
    </form>
  );
}

export function EditBusinessCardModal({
  isOpen,
  initialCard,
  defaultShareUrl,
  onSaved,
  onClose,
}: EditBusinessCardModalProps) {
  return (
    <FloatingModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Edit business card"
      maxWidthClassName="max-w-xl"
    >
      <div className="p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-col gap-1 pr-8">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
            Digital Business Card
          </span>
          <h2 className="font-headline text-2xl font-bold text-on-surface tracking-tight">
            Edit Business Card
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Customize your profile photo, job title, company name, and QR code destination.
          </p>
        </div>

        {isOpen && (
          <EditBusinessCardForm
            initialCard={initialCard}
            defaultShareUrl={defaultShareUrl}
            onSaved={onSaved}
            onClose={onClose}
          />
        )}
      </div>
    </FloatingModal>
  );
}
