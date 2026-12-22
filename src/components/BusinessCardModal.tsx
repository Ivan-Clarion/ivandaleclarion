"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Download, Pencil, Share2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  useBusinessCard,
  useContact,
  useEducation,
  useProfileName,
} from "@/context/PortfolioContext";
import { sortEducationHistory } from "@/lib/educationUtils";
import { getSiteUrl } from "@/lib/siteUrl";
import { downloadVCard } from "@/lib/vcard";
import { BusinessCard } from "./BusinessCard";
import { FloatingModal } from "./FloatingModal";

interface BusinessCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEdit?: () => void;
}

export function BusinessCardModal({ isOpen, onClose, onEdit }: BusinessCardModalProps) {
  const { isAdmin } = useAuth();
  const profileName = useProfileName();
  const businessCard = useBusinessCard();
  const education = useEducation();
  const contact = useContact();

  const [isFlipped, setIsFlipped] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const latestEducation = useMemo(
    () => sortEducationHistory(education)[0] ?? null,
    [education]
  );

  const canonicalShareUrl = `${getSiteUrl()}/business-card`;

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleShare = async () => {
    const shareUrl =
      typeof window !== "undefined" && window.location.origin
        ? `${window.location.origin}/business-card`
        : canonicalShareUrl;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${profileName} — Business Card`,
          text: `${profileName}${businessCard.jobTitle ? ` • ${businessCard.jobTitle}` : ""}`,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = shareUrl;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }

    setCopiedShare(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedShare(false), 2200);
  };

  const handleDownloadVCard = () => {
    downloadVCard({
      fullName: profileName,
      jobTitle: businessCard.jobTitle,
      companyName: businessCard.companyName,
      email: contact.email,
      phone: contact.phone,
      url: businessCard.qrUrl?.trim() || canonicalShareUrl,
      note: latestEducation ? `Education: ${latestEducation.schoolName}` : undefined,
    });
  };

  return (
    <FloatingModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel={`${profileName} business card`}
      maxWidthClassName="max-w-xl"
      headerActions={
        isAdmin && onEdit ? (
          <button
            type="button"
            onClick={onEdit}
            aria-label="Edit business card"
            title="Edit business card"
            className="w-9 h-9 rounded-full bg-surface-container-lowest/90 backdrop-blur-md border border-outline-variant/40 text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/60 shadow-sm flex items-center justify-center transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <Pencil className="w-4 h-4" />
          </button>
        ) : undefined
      }
    >
      <div className="p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-col gap-1 pr-14">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
            Digital Business Card
          </span>
          <h2 className="font-headline text-2xl font-bold text-on-surface tracking-tight">
            {profileName}
          </h2>
        </div>

        {/* Interactive Black Smoke 3D Business Card */}
        <BusinessCard
          profileName={profileName}
          businessCard={businessCard}
          latestEducation={latestEducation}
          contact={contact}
          defaultShareUrl={canonicalShareUrl}
          isFlipped={isFlipped}
          onToggleFlip={() => setIsFlipped((prev) => !prev)}
        />

        {/* Controls Bar */}
        <div className="flex flex-col gap-2.5 w-full max-w-[460px] mx-auto pt-3 border-t border-outline-variant/30">
          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label="Share business card link"
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-primary text-on-primary text-xs sm:text-[13px] font-semibold shadow-sm hover:scale-[1.01] transition-all cursor-pointer"
          >
            {copiedShare ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Link Copied
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                Share
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadVCard}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-surface-container-low hover:bg-surface-variant/60 border border-outline-variant/40 text-xs sm:text-[13px] font-medium text-on-surface transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Save Contact
          </button>
        </div>
      </div>
    </FloatingModal>
  );
}
