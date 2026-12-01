"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { AlertCircle, FileText, ImagePlus, Loader2, X } from "lucide-react";
import { AVAILABLE_ICONS, type IconKey } from "@/data/portfolio";
import { usePortfolioActions } from "@/context/PortfolioContext";
import { getCurrentYearMonth } from "@/lib/experienceUtils";
import { convertPdfFirstPageToImage } from "@/lib/pdfToImage";
import { FloatingModal } from "./FloatingModal";
import { PortfolioIcon } from "./PortfolioIcon";

interface AddCertificationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AddCertificationModal({ isOpen, onClose }: AddCertificationModalProps) {
  return (
    <FloatingModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Add professional certification"
      maxWidthClassName="max-w-xl"
    >
      <div className="p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-col gap-1 pr-8">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
            Professional Certifications
          </span>
          <h2 className="font-headline text-2xl font-bold text-on-surface tracking-tight">
            Add Certification
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Upload an image or PDF certificate — PDFs are automatically captured and converted into
            a preview image.
          </p>
        </div>

        {isOpen && <AddCertificationForm onClose={onClose} />}
      </div>
    </FloatingModal>
  );
}

function AddCertificationForm({ onClose }: { onClose: () => void }) {
  const { addCertification } = usePortfolioActions();
  const [title, setTitle] = useState("");
  const [issuer, setIssuer] = useState("");
  const [issuedMonth, setIssuedMonth] = useState(() => getCurrentYearMonth());
  const [details, setDetails] = useState("");
  const [icon, setIcon] = useState<IconKey>("cloud");
  const [verified, setVerified] = useState(true);
  const [imagePreview, setImagePreview] = useState<string | undefined>(undefined);
  const [sourceMeta, setSourceMeta] = useState<{ label: string; isPdf: boolean } | null>(null);
  const [isConvertingPdf, setIsConvertingPdf] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setCaptureError(null);

    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

    if (isPdf) {
      setIsConvertingPdf(true);
      try {
        const capturedDataUrl = await convertPdfFirstPageToImage(file);
        setImagePreview(capturedDataUrl);
        setSourceMeta({ label: `Captured from ${file.name}`, isPdf: true });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Could not render PDF preview.";
        setCaptureError(`Failed to capture PDF: ${message}`);
        setImagePreview(undefined);
        setSourceMeta(null);
      } finally {
        setIsConvertingPdf(false);
      }
      return;
    }

    if (file.size <= 1.2 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setImagePreview(reader.result);
          setSourceMeta({ label: file.name, isPdf: false });
        }
      };
      reader.readAsDataURL(file);
    } else {
      setImagePreview(URL.createObjectURL(file));
      setSourceMeta({ label: file.name, isPdf: false });
    }
  };

  const clearPreview = () => {
    setImagePreview(undefined);
    setSourceMeta(null);
    setCaptureError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim() || !issuer.trim() || !details.trim() || isConvertingPdf || isSaving) return;

    setIsSaving(true);
    setCaptureError(null);
    try {
      await addCertification({
        title: title.trim(),
        issuer: issuer.trim(),
        issuedMonth,
        icon,
        image: imagePreview,
        imageSource: sourceMeta ? (sourceMeta.isPdf ? "pdf" : "image") : null,
        details: details.trim(),
        verified,
      });
      onClose();
    } catch (err) {
      setCaptureError(err instanceof Error ? err.message : "Failed to save certification.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Certificate Image or PDF Upload + Live Preview */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            Certificate Image / PDF
          </span>
          {sourceMeta && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-on-surface-variant truncate max-w-[260px]">
              {sourceMeta.isPdf && <FileText className="w-3 h-3 shrink-0" />}
              <span className="truncate">{sourceMeta.label}</span>
            </span>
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

        {isConvertingPdf ? (
          <div className="w-full aspect-[16/10] rounded-2xl border border-outline-variant/40 bg-surface-container-low/80 flex flex-col items-center justify-center gap-3 text-center p-6">
            <Loader2 className="w-6 h-6 text-on-surface animate-spin" />
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-on-surface">
                Capturing PDF certificate...
              </span>
              <span className="text-xs text-on-surface-variant">
                Converting page 1 into a high-resolution image preview
              </span>
            </div>
          </div>
        ) : imagePreview ? (
          <div className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden border border-outline-variant/40 bg-surface-container-low shadow-inner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imagePreview}
              alt="Certificate preview"
              className="w-full h-full object-contain bg-white"
            />
            {sourceMeta?.isPdf && (
              <span className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md text-white text-[11px] font-medium inline-flex items-center gap-1.5">
                <FileText className="w-3 h-3" />
                Captured from PDF
              </span>
            )}
            <button
              type="button"
              onClick={clearPreview}
              aria-label="Remove certificate image"
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-black transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <label
            htmlFor="cert-image-upload"
            className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-outline-variant/60 hover:border-primary/60 bg-surface-container-low/50 hover:bg-surface-container-low transition-colors cursor-pointer text-center"
          >
            <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface">
              <ImagePlus className="w-5 h-5" />
            </div>
            <span className="text-sm font-semibold text-on-surface">
              Upload certificate PDF or Image
            </span>
            <span className="text-xs text-on-surface-variant">
              PDF files auto-capture page 1 into an image preview • PNG, JPG, WebP also supported
            </span>
            <input
              ref={fileInputRef}
              id="cert-image-upload"
              type="file"
              accept="image/*,application/pdf,.pdf"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        )}
      </div>

      {/* Title */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="cert-title"
          className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
        >
          Title of the Certificate
        </label>
        <input
          id="cert-title"
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. AWS Certified DevOps Engineer"
          className="w-full px-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
        />
      </div>

      {/* Issued By & Issued Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="cert-issuer"
            className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
          >
            Issued By
          </label>
          <input
            id="cert-issuer"
            type="text"
            required
            value={issuer}
            onChange={(e) => setIssuer(e.target.value)}
            placeholder="e.g. Amazon Web Services"
            className="w-full px-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="cert-date"
            className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
          >
            Issued Date
          </label>
          <input
            id="cert-date"
            type="month"
            required
            value={issuedMonth}
            onChange={(e) => setIssuedMonth(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface focus:outline-none focus:border-primary transition-colors"
          />
        </div>
      </div>

      {/* Details */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="cert-details"
          className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
        >
          Details
        </label>
        <textarea
          id="cert-details"
          required
          rows={3}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Describe the competencies and architecture domains validated by this credential..."
          className="w-full px-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors resize-none"
        />
      </div>

      {/* Icon Picker & Verified Toggle */}
      <div className="flex flex-col gap-2.5 p-4 rounded-2xl bg-surface-container-low/70 border border-outline-variant/30">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
            Card Icon
          </span>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-on-surface cursor-pointer select-none">
            <input
              type="checkbox"
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
              className="w-4 h-4 rounded accent-primary cursor-pointer"
            />
            Show Verified badge
          </label>
        </div>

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
          disabled={isConvertingPdf || isSaving}
          className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-sm font-medium shadow-sm hover:scale-[1.02] disabled:opacity-40 transition-all cursor-pointer disabled:cursor-not-allowed inline-flex items-center gap-2"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : isConvertingPdf ? (
            "Capturing..."
          ) : (
            "Add Certification"
          )}
        </button>
      </div>
    </form>
  );
}
