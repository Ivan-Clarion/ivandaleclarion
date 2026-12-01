"use client";

import { useState, type KeyboardEvent } from "react";
import { AlertCircle, Loader2, Plus, X } from "lucide-react";
import { useCoreStack, usePortfolioActions } from "@/context/PortfolioContext";
import { FloatingModal } from "./FloatingModal";

interface AddTechStackModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AddTechStackModal({ isOpen, onClose }: AddTechStackModalProps) {
  const coreStack = useCoreStack();
  const { addTechStackItems } = usePortfolioActions();
  const [inputValue, setInputValue] = useState("");
  const [stagedItems, setStagedItems] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    if (isSaving) return;
    setInputValue("");
    setStagedItems([]);
    setError(null);
    onClose();
  };

  const stageCurrentInput = () => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    const alreadyStaged = stagedItems.some((item) => item.toLowerCase() === lower);
    const alreadyInCore = coreStack.some((item) => item.toLowerCase() === lower);

    if (!alreadyStaged && !alreadyInCore) {
      setStagedItems((prev) => [...prev, trimmed]);
    }
    setInputValue("");
    if (error) setError(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      stageCurrentInput();
    }
  };

  const removeStaged = (target: string) => {
    setStagedItems((prev) => prev.filter((item) => item !== target));
  };

  const handleSave = async () => {
    const pending = inputValue.trim();
    const itemsToAdd = pending ? [...stagedItems, pending] : stagedItems;
    if (itemsToAdd.length === 0 || isSaving) return;

    setIsSaving(true);
    setError(null);
    try {
      await addTechStackItems(itemsToAdd);
      setInputValue("");
      setStagedItems([]);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save tech stack.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <FloatingModal
      isOpen={isOpen}
      onClose={handleClose}
      ariaLabel="Add core technologies and stack"
      maxWidthClassName="max-w-lg"
    >
      <div className="p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-col gap-1 pr-8">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
            Core Technologies &amp; Stack
          </span>
          <h2 className="font-headline text-2xl font-bold text-on-surface tracking-tight">
            Add Tech Stack
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Type a technology below and press Enter or click Add to queue multiple items.
          </p>
        </div>

        <div className="flex flex-col gap-5">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label
              htmlFor="tech-stack-input"
              className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
            >
              Tech Stack
            </label>
            <div className="flex items-center gap-2">
              <input
                id="tech-stack-input"
                type="text"
                disabled={isSaving}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="e.g. Docker, Supabase, GraphQL..."
                className="flex-1 px-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors disabled:opacity-60"
              />
              <button
                type="button"
                onClick={stageCurrentInput}
                disabled={!inputValue.trim() || isSaving}
                className="px-4 py-3 rounded-2xl bg-surface-container-high hover:bg-primary text-on-surface hover:text-on-primary border border-outline-variant/40 text-sm font-medium transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
          </div>

          {/* Staged Banner List Underneath Input */}
          <div className="flex flex-col gap-2.5 p-4 rounded-2xl bg-surface-container-low/80 border border-outline-variant/30 min-h-[84px]">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
              Added Tech Stack ({stagedItems.length})
            </span>

            {stagedItems.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                {stagedItems.map((tech) => (
                  <span
                    key={tech}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant/40 text-xs font-medium text-on-surface shadow-xs"
                  >
                    {tech}
                    <button
                      type="button"
                      onClick={() => removeStaged(tech)}
                      disabled={isSaving}
                      aria-label={`Remove ${tech}`}
                      className="w-4 h-4 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/60 transition-colors cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-on-surface-variant/80">
                Technologies you add will appear here as banners before saving.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-outline-variant/30">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSaving}
              className="px-5 py-2.5 rounded-full text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/50 transition-colors cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={(stagedItems.length === 0 && !inputValue.trim()) || isSaving}
              className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-sm font-medium shadow-sm hover:scale-[1.02] disabled:opacity-40 disabled:hover:scale-100 transition-all cursor-pointer disabled:cursor-not-allowed inline-flex items-center gap-2"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Stack"
              )}
            </button>
          </div>
        </div>
      </div>
    </FloatingModal>
  );
}
