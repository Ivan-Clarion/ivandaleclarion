"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, Globe, Loader2, Mail, Phone } from "lucide-react";
import type { ContactInfo } from "@/data/portfolio";
import { FloatingModal } from "./FloatingModal";

interface EditContactModalProps {
  isOpen: boolean;
  initialContact: ContactInfo;
  onSave: (next: ContactInfo) => Promise<void> | void;
  onClose: () => void;
}

function ContactForm({
  initialContact,
  onSave,
  onClose,
}: Omit<EditContactModalProps, "isOpen">) {
  const [email, setEmail] = useState(initialContact.email);
  const [phone, setPhone] = useState(initialContact.phone);
  const [linkedin, setLinkedin] = useState(initialContact.socials.linkedin);
  const [github, setGithub] = useState(initialContact.socials.github);
  const [facebook, setFacebook] = useState(initialContact.socials.facebook);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setError(null);
    try {
      await onSave({
        email: email.trim(),
        phone: phone.trim(),
        socials: {
          linkedin: linkedin.trim(),
          github: github.trim(),
          facebook: facebook.trim(),
        },
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update contact details.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="contact-email"
          className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
        >
          Contact Email
        </label>
        <div className="relative">
          <Mail className="w-4 h-4 text-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full pl-11 pr-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="contact-phone"
          className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
        >
          Mobile Number
        </label>
        <div className="relative">
          <Phone className="w-4 h-4 text-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="contact-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1 (555) 234-5678"
            className="w-full pl-11 pr-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 p-4 rounded-2xl bg-surface-container-low/70 border border-outline-variant/30">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
          <Globe className="w-3.5 h-3.5" />
          Social Links
        </span>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="contact-linkedin"
            className="text-[11px] font-medium text-on-surface-variant"
          >
            LinkedIn Link
          </label>
          <input
            id="contact-linkedin"
            type="url"
            value={linkedin}
            onChange={(e) => setLinkedin(e.target.value)}
            placeholder="https://linkedin.com/in/username"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="contact-github"
            className="text-[11px] font-medium text-on-surface-variant"
          >
            GitHub Link
          </label>
          <input
            id="contact-github"
            type="url"
            value={github}
            onChange={(e) => setGithub(e.target.value)}
            placeholder="https://github.com/username"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="contact-facebook"
            className="text-[11px] font-medium text-on-surface-variant"
          >
            Facebook Link
          </label>
          <input
            id="contact-facebook"
            type="url"
            value={facebook}
            onChange={(e) => setFacebook(e.target.value)}
            placeholder="https://facebook.com/username"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
          />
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
          disabled={isSaving}
          className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-sm font-medium shadow-sm hover:scale-[1.02] disabled:opacity-40 transition-all cursor-pointer inline-flex items-center gap-2"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Contact"
          )}
        </button>
      </div>
    </form>
  );
}

export function EditContactModal({
  isOpen,
  initialContact,
  onSave,
  onClose,
}: EditContactModalProps) {
  return (
    <FloatingModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Add or update contact details"
      maxWidthClassName="max-w-lg"
    >
      <div className="p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-col gap-1 pr-8">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
            Get in Touch
          </span>
          <h2 className="font-headline text-2xl font-bold text-on-surface tracking-tight">
            Contact &amp; Social Details
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Add or update your email, mobile number, and social profile links.
          </p>
        </div>

        {isOpen && (
          <ContactForm
            initialContact={initialContact}
            onSave={onSave}
            onClose={onClose}
          />
        )}
      </div>
    </FloatingModal>
  );
}
