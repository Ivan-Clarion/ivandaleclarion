"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { m } from "framer-motion";
import { Check, Copy, CreditCard, Mail, Phone, PhoneCall, Plus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  useBusinessCard,
  useContact,
  usePortfolioActions,
  usePortfolioLoading,
} from "@/context/PortfolioContext";
import {
  MOTION_EASE,
  VIEWPORT_SOME,
  cardItemVariants,
  fadeUpVariants,
  pillItemVariants,
  staggerContainerVariants,
} from "@/lib/motion";
import { getSiteUrl } from "@/lib/siteUrl";
import { ContactSkeleton } from "./Skeletons";

const EditContactModal = dynamic(
  () => import("./EditContactModal").then((mod) => mod.EditContactModal),
  { ssr: false }
);
const BusinessCardModal = dynamic(
  () => import("./BusinessCardModal").then((mod) => mod.BusinessCardModal),
  { ssr: false }
);
const EditBusinessCardModal = dynamic(
  () => import("./EditBusinessCardModal").then((mod) => mod.EditBusinessCardModal),
  { ssr: false }
);

function buildTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return `tel:${cleaned || phone}`;
}

export function ContactSection() {
  const { isAdmin } = useAuth();
  const contact = useContact();
  const businessCard = useBusinessCard();
  const loading = usePortfolioLoading();
  const { updateContact } = usePortfolioActions();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isBusinessCardOpen, setIsBusinessCardOpen] = useState(false);
  const [isEditBusinessCardOpen, setIsEditBusinessCardOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const defaultCardShareUrl = `${getSiteUrl()}/business-card`;

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = contact.email;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }

    setCopiedEmail(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedEmail(false), 2000);
  };

  return (
    <section
      id="contact"
      className="relative w-full py-20 px-6 md:px-12 border-t border-outline-variant/30 overflow-hidden scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto relative z-10">
        <m.div
          initial={{ opacity: 0, y: 32, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={VIEWPORT_SOME}
          transition={{ duration: 0.6, ease: MOTION_EASE }}
          className="relative bg-neutral-950 text-white rounded-[2.5rem] p-8 md:p-14 border border-white/10 shadow-2xl overflow-hidden"
        >
          {/* Ambient Blobs & Geometric Accent */}
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/5 blur-[90px] rounded-full pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-white/5 blur-[80px] rounded-full pointer-events-none" />
          <svg
            className="absolute top-6 right-6 w-12 h-12 text-white/10 pointer-events-none stroke-current fill-none stroke-[2]"
            viewBox="0 0 36 36"
          >
            <circle cx="18" cy="18" r="13" />
            <circle cx="24" cy="14" r="8" />
          </svg>

          <m.div
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_SOME}
            className="relative z-10 flex flex-col gap-10"
          >
            <m.div
              variants={fadeUpVariants}
              className="flex flex-col sm:flex-row sm:items-start justify-between gap-6"
            >
              <div className="flex flex-col items-start gap-4 max-w-2xl">
                <span className="px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-white/90 text-xs font-semibold uppercase tracking-wider">
                  Get in Touch
                </span>
                <h2 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-tight">
                  Let&apos;s collaborate on your next project.
                </h2>
                <p className="text-base sm:text-lg text-white/70 leading-relaxed">
                  Reach out directly via email, phone, or connect across professional channels.
                </p>
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(true)}
                  className="self-start inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white text-black hover:bg-white/90 text-xs font-semibold shadow-sm hover:scale-[1.02] transition-all cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Add Contact
                </button>
              )}
            </m.div>

            {loading.contact ? (
              <ContactSkeleton />
            ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
              {/* Direct Channels */}
              <div className="flex flex-col gap-4">
                <m.button
                  type="button"
                  variants={cardItemVariants}
                  onClick={handleCopyEmail}
                  aria-label={copiedEmail ? "Email copied to clipboard" : `Copy email ${contact.email}`}
                  title={copiedEmail ? "Copied!" : "Copy email address"}
                  className="group w-full text-left flex items-center justify-between p-5 rounded-2xl bg-white/5 border border-white/10 hover:border-white/30 hover:bg-white/10 transition-all duration-300 flex-1 cursor-pointer"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-white group-hover:scale-105 transition-transform shrink-0">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs uppercase tracking-wider text-white/50 font-medium block">
                        {copiedEmail ? "Copied to clipboard" : "Copy email"}
                      </span>
                      <span className="text-base sm:text-lg font-semibold text-white tracking-tight truncate block">
                        {contact.email}
                      </span>
                    </div>
                  </div>
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-all shrink-0 ml-3 ${
                      copiedEmail
                        ? "bg-white text-black"
                        : "bg-white/5 text-white/70 group-hover:bg-white group-hover:text-black"
                    }`}
                  >
                    {copiedEmail ? (
                      <Check className="w-[18px] h-[18px]" />
                    ) : (
                      <Copy className="w-[18px] h-[18px]" />
                    )}
                  </div>
                </m.button>

                <m.a
                  variants={cardItemVariants}
                  href={buildTelHref(contact.phone)}
                  className="group flex items-center justify-between p-5 rounded-2xl bg-white/5 border border-white/10 hover:border-white/30 hover:bg-white/10 transition-all duration-300 flex-1"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-white group-hover:scale-105 transition-transform shrink-0">
                      <Phone className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-xs uppercase tracking-wider text-white/50 font-medium block">
                        Direct Call
                      </span>
                      <span className="text-base sm:text-lg font-semibold text-white tracking-tight">
                        {contact.phone}
                      </span>
                    </div>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center text-white/70 group-hover:bg-white group-hover:text-black transition-all shrink-0">
                    <PhoneCall className="w-[18px] h-[18px]" />
                  </div>
                </m.a>
              </div>

              {/* Socials Card */}
              <m.div
                variants={cardItemVariants}
                className="flex flex-col justify-between p-6 sm:p-8 rounded-2xl bg-white/5 border border-white/10"
              >
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-white/50">
                    Socials
                  </span>
                  <h3 className="text-xl font-bold text-white tracking-tight">
                    Connect on Socials
                  </h3>
                  <p className="text-sm text-white/70 leading-relaxed">
                    Follow my open-source code repositories, technical write-ups, and career
                    milestones.
                  </p>
                </div>

                <div className="pt-6 mt-4 border-t border-white/10">
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-3.5 sm:gap-4 flex-wrap">
                      {contact.socials.linkedin && (
                        <m.a
                          variants={pillItemVariants}
                          href={contact.socials.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="LinkedIn"
                          className="w-14 h-14 rounded-full bg-white/10 hover:bg-white text-white hover:text-black transition-all duration-300 flex items-center justify-center border border-white/15 hover:scale-105 shadow-sm"
                        >
                          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                            <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                          </svg>
                        </m.a>
                      )}

                      {contact.socials.github && (
                        <m.a
                          variants={pillItemVariants}
                          href={contact.socials.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="GitHub"
                          className="w-14 h-14 rounded-full bg-white/10 hover:bg-white text-white hover:text-black transition-all duration-300 flex items-center justify-center border border-white/15 hover:scale-105 shadow-sm"
                        >
                          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                            <path
                              fillRule="evenodd"
                              clipRule="evenodd"
                              d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                            />
                          </svg>
                        </m.a>
                      )}

                      {contact.socials.facebook && (
                        <m.a
                          variants={pillItemVariants}
                          href={contact.socials.facebook}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Facebook"
                          className="w-14 h-14 rounded-full bg-white/10 hover:bg-white text-white hover:text-black transition-all duration-300 flex items-center justify-center border border-white/15 hover:scale-105 shadow-sm"
                        >
                          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                          </svg>
                        </m.a>
                      )}
                    </div>

                    <m.button
                      type="button"
                      variants={pillItemVariants}
                      onClick={() => setIsBusinessCardOpen(true)}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white text-black hover:bg-white/90 text-xs sm:text-[13px] font-semibold shadow-sm hover:scale-[1.03] transition-all cursor-pointer shrink-0"
                    >
                      <CreditCard className="w-4 h-4" />
                      View Business Card
                    </m.button>
                  </div>
                </div>
              </m.div>
            </div>
            )}
          </m.div>
        </m.div>
      </div>

      {isEditModalOpen && (
        <EditContactModal
          isOpen={isEditModalOpen}
          initialContact={contact}
          onSave={updateContact}
          onClose={() => setIsEditModalOpen(false)}
        />
      )}
      {isBusinessCardOpen && (
        <BusinessCardModal
          isOpen={isBusinessCardOpen}
          onClose={() => setIsBusinessCardOpen(false)}
          onEdit={
            isAdmin
              ? () => {
                  setIsBusinessCardOpen(false);
                  setIsEditBusinessCardOpen(true);
                }
              : undefined
          }
        />
      )}
      {isEditBusinessCardOpen && (
        <EditBusinessCardModal
          isOpen={isEditBusinessCardOpen}
          initialCard={businessCard}
          defaultShareUrl={defaultCardShareUrl}
          onSaved={() => setIsBusinessCardOpen(true)}
          onClose={() => setIsEditBusinessCardOpen(false)}
        />
      )}
    </section>
  );
}
