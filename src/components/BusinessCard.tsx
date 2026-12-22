"use client";

import { useEffect, useId, useState } from "react";
import { m } from "framer-motion";
import {
  Building2,
  Code2,
  GraduationCap,
  Mail,
  Phone,
  RotateCw,
} from "lucide-react";
import QRCode from "qrcode";
import { PROFILE, type BusinessCardInfo, type ContactInfo, type EducationItem } from "@/data/portfolio";

interface BusinessCardProps {
  profileName: string;
  businessCard: BusinessCardInfo;
  latestEducation: EducationItem | null;
  contact: ContactInfo;
  defaultShareUrl: string;
  isFlipped: boolean;
  onToggleFlip: () => void;
}

function CurvedDottedCornerAccent({ gradientId }: { gradientId: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 180 120"
      className="absolute top-0 left-0 w-40 h-28 sm:w-44 sm:h-30 pointer-events-none select-none z-10"
      fill="none"
    >
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.72)" />
          <stop offset="55%" stopColor="rgba(255,255,255,0.34)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.04)" />
        </linearGradient>
      </defs>
      {/* Primary curved dotted upper-left corner border */}
      <path
        d="M 14 96 L 14 36 A 22 22 0 0 1 36 14 L 144 14"
        stroke={`url(#${gradientId})`}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="1.5 8.5"
      />
      {/* Subtle secondary concentric dotted arc */}
      <path
        d="M 24 68 L 24 40 A 16 16 0 0 1 40 24 L 96 24"
        stroke={`url(#${gradientId})`}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeDasharray="1 7.5"
        opacity="0.45"
      />
    </svg>
  );
}

function BlackSmokeBackdrop({ accentId }: { accentId: string }) {
  return (
    <>
      {/* Deep black smoke layered gradient */}
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-[1.75rem] bg-[linear-gradient(135deg,#070709_0%,#111216_42%,#1c1f26_74%,#090a0d_100%)]"
      />
      {/* Soft atmospheric smoke plumes */}
      <div
        aria-hidden="true"
        className="absolute -top-16 -right-12 w-64 h-64 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.12),transparent)] blur-2xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-20 left-8 w-72 h-56 rounded-full bg-[radial-gradient(closest-side,rgba(148,163,184,0.12),transparent)] blur-2xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-[1.75rem] bg-[radial-gradient(ellipse_at_top_left,rgba(255,255,255,0.06),transparent_55%)] pointer-events-none"
      />
      {/* Curved dotted upper-left corner border */}
      <CurvedDottedCornerAccent gradientId={accentId} />
    </>
  );
}

function formatDisplayHost(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return `${parsed.host}${parsed.pathname === "/" ? "" : parsed.pathname}`;
  } catch {
    return rawUrl.replace(/^https?:\/\//i, "");
  }
}

function buildTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return `tel:${cleaned || phone}`;
}

export function BusinessCard({
  profileName,
  businessCard,
  latestEducation,
  contact,
  defaultShareUrl,
  isFlipped,
  onToggleFlip,
}: BusinessCardProps) {
  const uid = useId().replace(/:/g, "");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const effectiveQrLink = businessCard.qrUrl?.trim() || defaultShareUrl;
  const avatarSrc = businessCard.avatarUrl || PROFILE.portraitSrc;

  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(effectiveQrLink, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: "M",
      color: {
        dark: "#090a0d",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });

    return () => {
      active = false;
    };
  }, [effectiveQrLink]);

  return (
    <div className="w-full max-w-[460px] mx-auto [perspective:1400px]">
      <m.div
        role="button"
        tabIndex={0}
        aria-pressed={isFlipped}
        aria-label={
          isFlipped
            ? "Business card back side. Click to flip to front."
            : "Business card front side. Click to flip to back."
        }
        onClick={onToggleFlip}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onToggleFlip();
          }
        }}
        animate={{
          rotateY: isFlipped ? 180 : 0,
          scale: [1, 0.975, 1],
        }}
        transition={{
          rotateY: {
            type: "spring",
            stiffness: 185,
            damping: 22,
            mass: 0.95,
          },
          scale: {
            duration: 0.48,
            ease: [0.22, 1, 0.36, 1],
          },
        }}
        style={{ transformStyle: "preserve-3d" }}
        className="relative w-full aspect-[1.62/1] min-h-[252px] sm:min-h-[280px] cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-[1.75rem]"
      >
        {/* ======================== FRONT FACE ======================== */}
        <div
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
          className={`absolute inset-0 rounded-[1.75rem] border border-white/15 shadow-[0_24px_65px_rgba(0,0,0,0.45)] overflow-hidden text-white flex flex-col justify-between p-6 sm:p-7 ${
            isFlipped ? "pointer-events-none" : "pointer-events-auto"
          }`}
        >
          <BlackSmokeBackdrop accentId={`bc-dot-front-${uid}`} />

          {/* Glossy directional sheen on flip */}
          <m.div
            key={isFlipped ? "sheen-front-hide" : "sheen-front-show"}
            aria-hidden="true"
            initial={{ x: "-120%", opacity: 0.45 }}
            animate={{ x: "140%", opacity: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/12 to-transparent pointer-events-none z-10"
          />

          {/* Top Row: Circular Profile Picture | Justify Between | Website Logo */}
          <div className="relative z-20 flex items-center justify-between gap-4 pl-2 pt-1">
            <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden ring-2 ring-white/25 bg-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.5)] shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={avatarSrc}
                alt={profileName}
                className="w-full h-full object-cover object-top"
              />
            </div>

            <div className="flex items-center gap-2">
              <div
                aria-label="Website logo"
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/10 border border-white/15 backdrop-blur-md flex items-center justify-center text-white shadow-inner"
              >
                <Code2 className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.2} />
              </div>
            </div>
          </div>

          {/* Center Identity: Name, Job Title, Company Name */}
          <div className="relative z-20 flex flex-col gap-1 my-auto py-2 pl-1">
            <h3 className="font-headline text-xl sm:text-2xl font-bold tracking-tight text-white leading-tight truncate">
              {profileName}
            </h3>
            <p className="text-xs sm:text-sm font-medium text-white/85 tracking-wide truncate">
              {businessCard.jobTitle}
            </p>
            {businessCard.companyName && (
              <p className="inline-flex items-center gap-1.5 text-xs text-white/60 font-medium truncate mt-0.5">
                <Building2 className="w-3.5 h-3.5 shrink-0 text-white/45" />
                <span className="truncate">{businessCard.companyName}</span>
              </p>
            )}
          </div>

          {/* Bottom Strip: Latest School + Flip Hint */}
          <div className="relative z-20 pt-3 border-t border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <GraduationCap className="w-3.5 h-3.5 text-white/55 shrink-0" />
              <span className="text-[11px] sm:text-xs font-medium text-white/75 truncate">
                {latestEducation ? latestEducation.schoolName : "Educational background"}
              </span>
            </div>

            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/45 shrink-0">
              <RotateCw className="w-3 h-3" />
              Flip
            </span>
          </div>
        </div>

        {/* ======================== BACK FACE ======================== */}
        <div
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
          }}
          className={`absolute inset-0 rounded-[1.75rem] border border-white/15 shadow-[0_24px_65px_rgba(0,0,0,0.45)] overflow-hidden text-white flex flex-col justify-between p-6 sm:p-7 ${
            isFlipped ? "pointer-events-auto" : "pointer-events-none"
          }`}
        >
          <BlackSmokeBackdrop accentId={`bc-dot-back-${uid}`} />

          {/* Glossy directional sheen on flip */}
          <m.div
            key={isFlipped ? "sheen-back-show" : "sheen-back-hide"}
            aria-hidden="true"
            initial={{ x: "-120%", opacity: 0.45 }}
            animate={{ x: "140%", opacity: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/12 to-transparent pointer-events-none z-10"
          />

          {/* Top Micro Header */}
          <div className="relative z-20 flex items-center justify-between gap-3 pl-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">
              Scan &amp; Connect
            </span>
            <div className="w-8 h-8 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-white/90">
              <Code2 className="w-3.5 h-3.5" strokeWidth={2.2} />
            </div>
          </div>

          {/* Center Row: QR Code | Contact & Email */}
          <div className="relative z-20 flex items-center gap-4 sm:gap-5 my-auto py-1">
            <div className="p-2 rounded-2xl bg-white shadow-[0_10px_30px_rgba(0,0,0,0.45)] shrink-0">
              {qrDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrDataUrl}
                  alt={`QR code linking to ${effectiveQrLink}`}
                  className="w-24 h-24 sm:w-28 sm:h-28 block rounded-lg"
                />
              ) : (
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg bg-neutral-200 animate-pulse" />
              )}
            </div>

            <div className="flex flex-col gap-3 min-w-0 flex-1">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45">
                  Contact
                </span>
                <a
                  href={buildTelHref(contact.phone)}
                  onClick={(event) => event.stopPropagation()}
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-white hover:text-white/80 transition-colors truncate"
                >
                  <Phone className="w-3.5 h-3.5 text-white/55 shrink-0" />
                  <span className="truncate">{contact.phone}</span>
                </a>
              </div>

              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45">
                  Email
                </span>
                <a
                  href={`mailto:${contact.email}`}
                  onClick={(event) => event.stopPropagation()}
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-white hover:text-white/80 transition-colors truncate"
                >
                  <Mail className="w-3.5 h-3.5 text-white/55 shrink-0" />
                  <span className="truncate">{contact.email}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Bottom Strip: QR Target Link + Flip Hint */}
          <div className="relative z-20 pt-3 border-t border-white/10 flex items-center justify-between gap-3">
            <span className="text-[11px] font-medium text-white/55 truncate">
              {formatDisplayHost(effectiveQrLink)}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/45 shrink-0">
              <RotateCw className="w-3 h-3" />
              Front
            </span>
          </div>
        </div>
      </m.div>
    </div>
  );
}
