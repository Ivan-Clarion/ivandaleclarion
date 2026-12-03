"use client";

import { ArrowUpRight, Calendar, Globe, Layers, Pencil } from "lucide-react";
import type { ProjectItem } from "@/data/portfolio";
import { useAuth } from "@/context/AuthContext";
import { FloatingModal } from "./FloatingModal";
import { ModalPreviewImage } from "./ModalPreviewImage";
import { PortfolioIcon } from "./PortfolioIcon";

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
  onEdit?: (project: ProjectItem) => void;
}

export function ProjectModal({ project, onClose, onEdit }: ProjectModalProps) {
  const { isAdmin } = useAuth();

  return (
    <FloatingModal
      isOpen={project !== null}
      onClose={onClose}
      ariaLabel={project ? `${project.title} project details` : "Project details"}
      maxWidthClassName="max-w-2xl"
      headerActions={
        isAdmin && project && onEdit ? (
          <button
            type="button"
            onClick={() => onEdit(project)}
            aria-label={`Edit ${project.title}`}
            title="Edit project"
            className="w-9 h-9 rounded-full bg-surface-container-lowest/90 backdrop-blur-md border border-outline-variant/40 text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/60 shadow-sm flex items-center justify-center transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <Pencil className="w-4 h-4" />
          </button>
        ) : undefined
      }
    >
      {project && (
        <div className="p-6 sm:p-8 flex flex-col gap-6">
          {/* Snapshot of the Website Image */}
          <div className="relative w-full aspect-[16/9] rounded-[1.5rem] overflow-hidden border border-outline-variant/40 bg-gradient-to-br from-surface-container-low via-surface-container to-surface-container-high shadow-inner">
            <ModalPreviewImage
              src={project.image}
              alt={`${project.title} website snapshot`}
              imgClassName="w-full h-full object-cover object-top"
              fallback={
                /* Monochrome Website Browser Snapshot Placeholder */
                <div className="w-full h-full flex flex-col">
                  {/* Browser Chrome Bar */}
                  <div className="flex items-center gap-2 px-4 py-2.5 bg-surface-container-lowest/80 border-b border-outline-variant/30">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-outline-variant/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-outline-variant/60" />
                      <span className="w-2.5 h-2.5 rounded-full bg-outline-variant/40" />
                    </div>
                    <div className="ml-2 flex-1 max-w-xs px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant/30 text-[10px] text-on-surface-variant flex items-center gap-1.5 truncate">
                      <Globe className="w-3 h-3 shrink-0" />
                      <span className="truncate">{project.liveUrl.replace(/^https?:\/\//, "")}</span>
                    </div>
                  </div>

                  {/* Snapshot Wireframe Preview */}
                  <div className="relative flex-1 p-6 flex flex-col items-center justify-center text-center gap-3 overflow-hidden">
                    <div className="absolute -bottom-16 -right-12 w-48 h-48 rounded-full bg-primary/5 blur-2xl pointer-events-none" />
                    <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center shadow-md">
                      <PortfolioIcon name={project.icon} className="w-6 h-6" />
                    </div>
                    <div className="flex flex-col gap-1 max-w-md">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-on-surface-variant">
                        Website Preview Snapshot
                      </span>
                      <p className="font-headline text-lg sm:text-xl font-bold text-on-surface tracking-tight">
                        {project.title}
                      </p>
                    </div>
                  </div>
                </div>
              }
            />
          </div>

          {/* System Name & Issued Date */}
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-high/70 border border-outline-variant/30 text-xs font-medium text-on-surface-variant">
                <Calendar className="w-3.5 h-3.5" />
                Issued {project.date}
              </span>
            </div>

            <h3 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface tracking-tight leading-tight">
              {project.title}
            </h3>
          </div>

          {/* Details */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
              Details
            </span>
            <p className="text-sm sm:text-[15px] text-on-surface-variant leading-relaxed">
              {project.details}
            </p>
          </div>

          {/* Tech Stack Banner */}
          <div className="flex flex-col gap-3 p-4 sm:p-5 rounded-2xl bg-surface-container-low/80 border border-outline-variant/30">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
              <Layers className="w-3.5 h-3.5" />
              Tech Stack
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {project.techStack.map((tech) => (
                <span
                  key={tech}
                  className="px-3.5 py-1.5 rounded-full bg-surface-container-lowest/90 border border-outline-variant/40 text-xs font-medium text-on-surface shadow-xs"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          {/* Footer Action Row: Visit button | GitHub icon */}
          <div className="pt-4 border-t border-outline-variant/30 flex items-center justify-between sm:justify-end gap-3">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-none px-7 py-3 rounded-full bg-primary text-on-primary text-sm font-medium tracking-[0.01em] shadow-[0_8px_24px_rgba(0,0,0,0.14)] hover:scale-[1.02] transition-all flex items-center justify-center gap-2 group"
              >
                Visit
                <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>

              <div className="h-7 w-px bg-outline-variant/40" aria-hidden="true" />

              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`View ${project.title} on GitHub`}
                title="View on GitHub"
                className="w-11 h-11 shrink-0 rounded-full bg-surface-container-high/60 hover:bg-primary text-on-surface hover:text-on-primary border border-outline-variant/40 transition-all duration-200 flex items-center justify-center hover:scale-105 shadow-xs"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                  />
                </svg>
              </a>
            </div>
          </div>
        </div>
      )}
    </FloatingModal>
  );
}
