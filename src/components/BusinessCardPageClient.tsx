"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, Check, Download, Pencil, Share2 } from "lucide-react";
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

const EditBusinessCardModal = dynamic(
  () => import("./EditBusinessCardModal").then((mod) => mod.EditBusinessCardModal),
  { ssr: false }
);

export function BusinessCardPageClient() {
  const { isAdmin } = useAuth();
  const profileName = useProfileName();
  const businessCard = useBusinessCard();
  const education = useEducation();
  const contact = useContact();

  const [isFlipped, setIsFlipped] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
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
          title: `${profileName} — Digital Business Card`,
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
    <main className="relative min-h-screen w-full bg-background text-on-surface flex flex-col items-center justify-center px-6 py-12 overflow-hidden">
      {/* Subtle monochrome ambient lighting */}
      <div
        aria-hidden="true"
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] h-[320px] rounded-full bg-[radial-gradient(closest-side,var(--surface-variant),transparent)] opacity-45 pointer-events-none"
      />

      <div className="relative z-10 w-full max-w-lg flex flex-col items-center gap-7">
        {/* Top Bar */}
        <div className="w-full flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container-lowest/90 border border-outline-variant/40 text-xs font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/50 transition-all shadow-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Portfolio
          </Link>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setIsEditOpen(true)}
              aria-label="Edit business card"
              title="Edit business card"
              className="w-9 h-9 rounded-full bg-surface-container-lowest/90 border border-outline-variant/40 text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/60 shadow-xs flex items-center justify-center transition-all cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Heading */}
        <div className="text-center flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-on-surface-variant">
            Digital Business Card
          </span>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
            {profileName}
          </h1>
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

        {/* Controls */}
        <div className="flex flex-col gap-2.5 w-full max-w-[460px] mx-auto">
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
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-surface-container-lowest/90 hover:bg-surface-variant/60 border border-outline-variant/40 text-xs sm:text-[13px] font-medium text-on-surface transition-all shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Save Contact
          </button>
        </div>
      </div>

      {isEditOpen && (
        <EditBusinessCardModal
          isOpen={isEditOpen}
          initialCard={businessCard}
          defaultShareUrl={canonicalShareUrl}
          onClose={() => setIsEditOpen(false)}
        />
      )}
    </main>
  );
}
