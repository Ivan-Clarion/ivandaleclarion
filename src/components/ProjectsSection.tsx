"use client";

import { memo, useCallback, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, m, useInView } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import type { ProjectItem } from "@/data/portfolio";
import { useAuth } from "@/context/AuthContext";
import {
  usePortfolioActions,
  usePortfolioLoading,
  useProjects,
} from "@/context/PortfolioContext";
import {
  MOTION_EASE,
  VIEWPORT_ONCE,
  VIEWPORT_SOME,
  cardItemVariants,
  staggerContainerVariants,
} from "@/lib/motion";
import { PortfolioIcon } from "./PortfolioIcon";
import { ProjectsSkeleton } from "./Skeletons";

const ProjectModal = dynamic(
  () => import("./ProjectModal").then((mod) => mod.ProjectModal),
  { ssr: false }
);
const AddProjectModal = dynamic(
  () => import("./AddProjectModal").then((mod) => mod.AddProjectModal),
  { ssr: false }
);

const ITEMS_PER_PAGE = 8;

interface ProjectCardProps {
  project: ProjectItem;
  isAdmin: boolean;
  onSelect: (project: ProjectItem) => void;
  onDelete: (id: string) => void;
}

const ProjectCard = memo(function ProjectCard({
  project,
  isAdmin,
  onSelect,
  onDelete,
}: ProjectCardProps) {
  return (
    <m.div
      variants={cardItemVariants}
      className="group relative flex flex-col justify-between p-6 rounded-[2rem] bg-surface-container-lowest/80 backdrop-blur-md border border-outline-variant/40 shadow-[0_8px_32px_rgba(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)] hover:scale-[1.01] hover:border-primary/40 transition-all duration-300 min-h-[320px] h-full"
    >
      {isAdmin && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onDelete(project.id);
          }}
          aria-label={`Delete ${project.title}`}
          title="Delete project"
          className="absolute -top-2 -right-2 z-20 w-8 h-8 rounded-full bg-surface-container-lowest border border-outline-variant/50 text-on-surface-variant hover:bg-red-500 hover:text-white hover:border-red-500 shadow-md flex items-center justify-center transition-all cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-on-surface-variant">
            {project.date}
          </span>
          <span className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface group-hover:bg-primary group-hover:text-on-primary transition-colors duration-300">
            <PortfolioIcon name={project.icon} className="w-[17px] h-[17px]" />
          </span>
        </div>

        <div>
          <h3 className="text-lg font-bold text-on-surface tracking-tight mt-1">
            {project.title}
          </h3>
          <p className="text-sm text-on-surface-variant leading-relaxed mt-2 line-clamp-3">
            {project.description}
          </p>
        </div>
      </div>

      <div className="pt-4 border-t border-outline-variant/20 mt-auto">
        <button
          type="button"
          onClick={() => onSelect(project)}
          className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium text-on-surface-variant hover:text-on-surface bg-surface-container-high/40 hover:bg-surface-variant/50 border border-outline-variant/30 hover:border-primary/40 transition-all duration-200 shadow-sm cursor-pointer"
        >
          View Project
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </m.div>
  );
});

export function ProjectsSection() {
  const { isAdmin } = useAuth();
  const projects = useProjects();
  const loading = usePortfolioLoading();
  const { deleteProject } = usePortfolioActions();

  const [page, setPage] = useState(1);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const isGridInView = useInView(gridRef, VIEWPORT_SOME);

  const handleSelect = useCallback((project: ProjectItem) => {
    setSelectedProject(project);
  }, []);

  const handleEdit = useCallback((project: ProjectItem) => {
    if (!isAdmin) return;
    setSelectedProject(null);
    setEditingProject(project);
    setIsAddModalOpen(true);
  }, [isAdmin]);

  const handleDelete = useCallback(
    (id: string) => {
      void deleteProject(id);
    },
    [deleteProject]
  );

  const totalPages = Math.max(1, Math.ceil(projects.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
  const visibleProjects = projects.slice(startIdx, startIdx + ITEMS_PER_PAGE);
  const showingFrom = projects.length === 0 ? 0 : startIdx + 1;
  const showingTo = Math.min(startIdx + ITEMS_PER_PAGE, projects.length);

  return (
    <section
      id="projects"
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
          <div className="flex flex-col items-center md:items-start text-center md:text-left gap-4">
            <div className="flex flex-col gap-2">
              <h2 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-bold text-on-surface tracking-tight leading-tight">
                Featured Projects
              </h2>
              <p className="text-on-surface-variant max-w-2xl text-base sm:text-lg leading-relaxed">
                Production-ready software, distributed systems, and modern web applications built
                for scale and performance.
              </p>
            </div>
          </div>

          {isAdmin && (
            <div className="flex justify-center md:justify-end shrink-0">
              <button
                type="button"
                onClick={() => {
                  setEditingProject(null);
                  setIsAddModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-medium shadow-sm hover:scale-[1.02] transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Project
              </button>
            </div>
          )}
        </m.div>

        {loading.projects ? (
          <ProjectsSkeleton />
        ) : (
          <>
            {/* Grid */}
            <div ref={gridRef} className="w-full">
              <AnimatePresence mode="wait">
                <m.div
                  key={currentPage}
                  variants={staggerContainerVariants}
                  initial="hidden"
                  animate={isGridInView ? "visible" : "hidden"}
                  exit="exit"
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-2"
                >
                  {visibleProjects.map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      isAdmin={isAdmin}
                      onSelect={handleSelect}
                      onDelete={handleDelete}
                    />
                  ))}
                </m.div>
              </AnimatePresence>

              {projects.length === 0 && (
                <div className="text-center py-12 text-sm text-on-surface-variant">
                  No projects added yet.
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
                Showing {showingFrom}–{showingTo} of {projects.length} projects
              </div>

              <div className="inline-flex items-center gap-2 p-1.5 rounded-full bg-surface-container-lowest/80 backdrop-blur-md border border-outline-variant/40 shadow-sm">
                <button
                  type="button"
                  onClick={() => setPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  aria-label="Previous projects page"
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
                  aria-label="Next projects page"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/50 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-[18px] h-[18px]" />
                </button>
              </div>
            </m.div>
          </>
        )}
      </div>

      {selectedProject !== null && (
        <ProjectModal
          project={selectedProject}
          onClose={() => setSelectedProject(null)}
          onEdit={isAdmin ? handleEdit : undefined}
        />
      )}
      {isAddModalOpen && (
        <AddProjectModal
          isOpen={isAddModalOpen}
          initialProject={editingProject}
          onSaved={(updated) => setSelectedProject(updated)}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingProject(null);
          }}
        />
      )}
    </section>
  );
}
