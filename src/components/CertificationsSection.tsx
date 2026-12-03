"use client";

import { memo, useCallback, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, m, useInView } from "framer-motion";
import {
  ArrowUpRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
} from "lucide-react";
import type { CertificationItem } from "@/data/portfolio";
import { useAuth } from "@/context/AuthContext";
import {
  useCertifications,
  usePortfolioActions,
  usePortfolioLoading,
} from "@/context/PortfolioContext";
import {
  MOTION_EASE,
  VIEWPORT_ONCE,
  VIEWPORT_SOME,
  cardItemVariants,
  fastStaggerContainerVariants,
} from "@/lib/motion";
import { PortfolioIcon } from "./PortfolioIcon";
import { CertificationsSkeleton } from "./Skeletons";

const CertificationModal = dynamic(
  () => import("./CertificationModal").then((mod) => mod.CertificationModal),
  { ssr: false }
);
const AddCertificationModal = dynamic(
  () => import("./AddCertificationModal").then((mod) => mod.AddCertificationModal),
  { ssr: false }
);

const ITEMS_PER_PAGE = 10;

interface CertificationCardProps {
  cert: CertificationItem;
  isAdmin: boolean;
  onSelect: (cert: CertificationItem) => void;
  onDelete: (id: string) => void;
}

const CertificationCard = memo(function CertificationCard({
  cert,
  isAdmin,
  onSelect,
  onDelete,
}: CertificationCardProps) {
  return (
    <m.div
      variants={cardItemVariants}
      className="group relative flex flex-col justify-between p-5 rounded-[2rem] bg-surface-container-lowest/80 backdrop-blur-md border border-outline-variant/40 shadow-[0_8px_32px_rgba(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)] hover:scale-[1.02] hover:border-primary/40 transition-all duration-300 min-h-[220px]"
    >
      {isAdmin && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onDelete(cert.id);
          }}
          aria-label={`Delete ${cert.title}`}
          title="Delete certification"
          className="absolute -top-2 -right-2 z-20 w-8 h-8 rounded-full bg-surface-container-lowest border border-outline-variant/50 text-on-surface-variant hover:bg-red-500 hover:text-white hover:border-red-500 shadow-md flex items-center justify-center transition-all cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface group-hover:bg-primary group-hover:text-on-primary transition-colors duration-300">
            <PortfolioIcon name={cert.icon} className="w-[17px] h-[17px]" />
          </div>
          <span className="text-[11px] font-medium tracking-[0.04em] text-on-surface-variant">
            {cert.date}
          </span>
        </div>

        <div>
          <h3 className="text-sm sm:text-base font-semibold text-on-surface leading-snug line-clamp-2 mt-1">
            {cert.title}
          </h3>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">{cert.issuer}</p>
          {cert.verified && (
            <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-on-surface bg-surface-container-high/60 px-2 py-0.5 rounded-full">
              <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
              Verified
            </span>
          )}
        </div>
      </div>

      <div className="pt-3 mt-3 border-t border-outline-variant/20">
        <button
          type="button"
          onClick={() => onSelect(cert)}
          className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium text-on-surface-variant hover:text-on-surface bg-surface-container-high/40 hover:bg-surface-variant/50 border border-outline-variant/30 hover:border-primary/40 transition-all duration-200 shadow-sm cursor-pointer"
        >
          View
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </m.div>
  );
});

export function CertificationsSection() {
  const { isAdmin } = useAuth();
  const certifications = useCertifications();
  const loading = usePortfolioLoading();
  const { deleteCertification } = usePortfolioActions();

  const [page, setPage] = useState(1);
  const [selectedCert, setSelectedCert] = useState<CertificationItem | null>(null);
  const [editingCert, setEditingCert] = useState<CertificationItem | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const isGridInView = useInView(gridRef, VIEWPORT_SOME);

  const handleSelect = useCallback((cert: CertificationItem) => {
    setSelectedCert(cert);
  }, []);

  const handleEdit = useCallback((cert: CertificationItem) => {
    if (!isAdmin) return;
    setSelectedCert(null);
    setEditingCert(cert);
    setIsAddModalOpen(true);
  }, [isAdmin]);

  const handleDelete = useCallback(
    (id: string) => {
      void deleteCertification(id);
    },
    [deleteCertification]
  );

  const totalPages = Math.max(1, Math.ceil(certifications.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
  const visibleCerts = certifications.slice(startIdx, startIdx + ITEMS_PER_PAGE);
  const showingFrom = certifications.length === 0 ? 0 : startIdx + 1;
  const showingTo = Math.min(startIdx + ITEMS_PER_PAGE, certifications.length);

  return (
    <section
      id="certification"
      className="relative w-full py-20 px-6 md:px-12 border-t border-outline-variant/30 overflow-hidden scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-12 relative z-10">
        {/* Heading — Justify Between */}
        <m.div
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.55, ease: MOTION_EASE }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6"
        >
          <div className="flex flex-col gap-2 text-center md:text-left">
            <h2 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-bold text-on-surface tracking-tight leading-tight">
              Professional Certifications
            </h2>
            <p className="text-on-surface-variant max-w-2xl text-base sm:text-lg leading-relaxed">
              Industry-recognized credentials validating expertise in cloud architectures,
              full-stack systems, and modern software development.
            </p>
          </div>

          {isAdmin && (
            <div className="flex justify-center md:justify-end shrink-0">
              <button
                type="button"
                onClick={() => {
                  setEditingCert(null);
                  setIsAddModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-medium shadow-sm hover:scale-[1.02] transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Certification
              </button>
            </div>
          )}
        </m.div>

        {loading.certifications ? (
          <CertificationsSkeleton />
        ) : (
          <>
            {/* Grid */}
            <div ref={gridRef} className="w-full">
              <AnimatePresence mode="wait">
                <m.div
                  key={currentPage}
                  variants={fastStaggerContainerVariants}
                  initial="hidden"
                  animate={isGridInView ? "visible" : "hidden"}
                  exit="exit"
                  className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 pt-2"
                >
                  {visibleCerts.map((cert) => (
                    <CertificationCard
                      key={cert.id}
                      cert={cert}
                      isAdmin={isAdmin}
                      onSelect={handleSelect}
                      onDelete={handleDelete}
                    />
                  ))}
                </m.div>
              </AnimatePresence>

              {certifications.length === 0 && (
                <div className="text-center py-12 text-sm text-on-surface-variant">
                  No certifications added yet.
                </div>
              )}
            </div>

            {/* Pagination */}
            <m.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.45, ease: MOTION_EASE }}
              className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-outline-variant/20"
            >
              <div className="text-[12px] font-medium tracking-[0.02em] text-on-surface-variant">
                Showing {showingFrom}–{showingTo} of {certifications.length} credentials
              </div>

              <div className="inline-flex items-center gap-2 p-1.5 rounded-full bg-surface-container-lowest/80 backdrop-blur-md border border-outline-variant/40 shadow-sm">
                <button
                  type="button"
                  onClick={() => setPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  aria-label="Previous certifications page"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/50 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-[18px] h-[18px]" />
                </button>

                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => {
                  const isActive = pageNum === currentPage;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setPage(pageNum)}
                      className={`w-8 h-8 rounded-full text-[12px] font-semibold flex items-center justify-center transition-all cursor-pointer ${
                        isActive
                          ? "bg-primary text-on-primary shadow-sm"
                          : "text-on-surface-variant hover:bg-surface-variant/50"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  aria-label="Next certifications page"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/50 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-[18px] h-[18px]" />
                </button>
              </div>
            </m.div>
          </>
        )}
      </div>

      {selectedCert !== null && (
        <CertificationModal
          certification={selectedCert}
          onClose={() => setSelectedCert(null)}
          onEdit={isAdmin ? handleEdit : undefined}
        />
      )}
      {isAddModalOpen && (
        <AddCertificationModal
          isOpen={isAddModalOpen}
          initialCertification={editingCert}
          onSaved={(updated) => setSelectedCert(updated)}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingCert(null);
          }}
        />
      )}
    </section>
  );
}
