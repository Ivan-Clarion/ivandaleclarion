"use client";

import { Award, BadgeCheck, Building2, Calendar, Pencil } from "lucide-react";
import { PROFILE, type CertificationItem } from "@/data/portfolio";
import { useAuth } from "@/context/AuthContext";
import { FloatingModal } from "./FloatingModal";
import { ModalPreviewImage } from "./ModalPreviewImage";
import { PortfolioIcon } from "./PortfolioIcon";

interface CertificationModalProps {
  certification: CertificationItem | null;
  onClose: () => void;
  onEdit?: (certification: CertificationItem) => void;
}

export function CertificationModal({
  certification,
  onClose,
  onEdit,
}: CertificationModalProps) {
  const { isAdmin } = useAuth();

  return (
    <FloatingModal
      isOpen={certification !== null}
      onClose={onClose}
      ariaLabel={certification ? `${certification.title} certificate details` : "Certificate details"}
      maxWidthClassName="max-w-xl"
      headerActions={
        isAdmin && certification && onEdit ? (
          <button
            type="button"
            onClick={() => onEdit(certification)}
            aria-label={`Edit ${certification.title}`}
            title="Edit certification"
            className="w-9 h-9 rounded-full bg-surface-container-lowest/90 backdrop-blur-md border border-outline-variant/40 text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/60 shadow-sm flex items-center justify-center transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <Pencil className="w-4 h-4" />
          </button>
        ) : undefined
      }
    >
      {certification && (
        <div className="p-6 sm:p-8 flex flex-col gap-6">
          {/* Image of the Certificate */}
          <div className="relative w-full aspect-[16/10] rounded-[1.5rem] overflow-hidden border border-outline-variant/40 bg-gradient-to-br from-surface-container-low via-surface-container to-surface-container-high shadow-inner">
            <ModalPreviewImage
              src={certification.image}
              alt={`${certification.title} certificate`}
              imgClassName="w-full h-full object-cover"
              fallback={
                /* Monochrome Certificate Preview Placeholder */
                <div className="relative w-full h-full p-6 sm:p-8 flex flex-col justify-between">
                  <div className="absolute inset-3 rounded-[1.1rem] border border-outline-variant/40 pointer-events-none" />
                  <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-primary/5 blur-2xl pointer-events-none" />

                  <div className="relative z-10 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-sm">
                        <PortfolioIcon name={certification.icon} className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-on-surface-variant">
                          Official Credential
                        </span>
                        <span className="text-xs font-semibold text-on-surface">
                          {certification.issuer}
                        </span>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-lowest/80 border border-outline-variant/40 text-[11px] font-medium text-on-surface">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      Verified
                    </span>
                  </div>

                  <div className="relative z-10 text-center px-2">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-on-surface-variant block mb-1.5">
                      Certificate of Achievement
                    </span>
                    <p className="font-headline text-lg sm:text-2xl font-bold text-on-surface tracking-tight leading-snug">
                      {certification.title}
                    </p>
                    <p className="text-xs text-on-surface-variant mt-1.5">
                      Awarded to <span className="font-semibold text-on-surface">{PROFILE.name}</span>
                    </p>
                  </div>

                  <div className="relative z-10 flex items-center justify-between text-[11px] text-on-surface-variant pt-2 border-t border-outline-variant/30">
                    <span className="inline-flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-on-surface" />
                      ID: {certification.id.toUpperCase()}
                    </span>
                    <span className="font-medium text-on-surface">{certification.date}</span>
                  </div>
                </div>
              }
            />
          </div>

          {/* Title & Metadata */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-high/70 border border-outline-variant/30 text-xs font-medium text-on-surface">
                <Building2 className="w-3.5 h-3.5 text-on-surface-variant" />
                Issued by {certification.issuer}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-high/70 border border-outline-variant/30 text-xs font-medium text-on-surface-variant">
                <Calendar className="w-3.5 h-3.5" />
                {certification.date}
              </span>
            </div>

            <h3 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface tracking-tight leading-tight">
              {certification.title}
            </h3>
          </div>

          {/* Details */}
          <div className="flex flex-col gap-2 p-4 sm:p-5 rounded-2xl bg-surface-container-low/80 border border-outline-variant/30">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
              Details
            </span>
            <p className="text-sm sm:text-[15px] text-on-surface-variant leading-relaxed">
              {certification.details}
            </p>
          </div>
        </div>
      )}
    </FloatingModal>
  );
}
