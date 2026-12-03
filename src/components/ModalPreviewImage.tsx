"use client";

import { useCallback, useState, type ReactNode } from "react";

interface ModalPreviewImageProps {
  src?: string;
  alt: string;
  imgClassName?: string;
  fallback: ReactNode;
}

interface LoadedImageProps {
  src: string;
  alt: string;
  imgClassName: string;
  fallback: ReactNode;
}

function PreviewImageWithSkeleton({
  src,
  alt,
  imgClassName,
  fallback,
}: LoadedImageProps) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");

  const handleImgRef = useCallback((node: HTMLImageElement | null) => {
    if (!node || !node.complete) return;
    const nextStatus = node.naturalWidth > 0 ? "loaded" : "error";
    setStatus((prev) => (prev === nextStatus ? prev : nextStatus));
  }, []);

  if (status === "error") {
    return <>{fallback}</>;
  }

  return (
    <>
      {status === "loading" && (
        <div
          role="status"
          aria-label="Loading preview image"
          className="absolute inset-0 z-10 flex flex-col justify-between p-5 sm:p-6 bg-surface-container-low/95 animate-pulse"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="h-5 w-28 rounded-full bg-surface-container-high/90 border border-outline-variant/20" />
            <div className="h-5 w-16 rounded-full bg-surface-container-high/90 border border-outline-variant/20" />
          </div>

          <div className="flex flex-col items-center gap-2.5">
            <div className="h-10 w-10 rounded-2xl bg-surface-container-high/90 border border-outline-variant/20" />
            <div className="h-3.5 w-40 max-w-[70%] rounded-full bg-surface-container-high/90 border border-outline-variant/20" />
            <div className="h-2.5 w-24 max-w-[50%] rounded-full bg-surface-container-high/80 border border-outline-variant/20" />
          </div>

          <div className="h-3 w-full rounded-full bg-surface-container-high/80 border border-outline-variant/20" />
          <span className="sr-only">Loading preview image...</span>
        </div>
      )}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={handleImgRef}
        src={src}
        alt={alt}
        decoding="async"
        onLoad={() => setStatus("loaded")}
        onError={() => setStatus("error")}
        className={`${imgClassName} transition-opacity duration-300 ${
          status === "loaded" ? "opacity-100" : "opacity-0"
        }`}
      />
    </>
  );
}

export function ModalPreviewImage({
  src,
  alt,
  imgClassName = "w-full h-full object-cover",
  fallback,
}: ModalPreviewImageProps) {
  if (!src) {
    return <>{fallback}</>;
  }

  return (
    <PreviewImageWithSkeleton
      key={src}
      src={src}
      alt={alt}
      imgClassName={imgClassName}
      fallback={fallback}
    />
  );
}
