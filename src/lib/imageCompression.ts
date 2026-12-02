export interface ImageCompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  maxBytes?: number;
  backgroundFill?: string;
}

export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  bytes: number;
  mimeType: "image/webp" | "image/jpeg";
}

const DEFAULT_MAX_WIDTH = 1600;
const DEFAULT_MAX_HEIGHT = 1600;
const DEFAULT_QUALITY = 0.82;
const DEFAULT_MAX_BYTES = 380 * 1024; // ~380 KB target ceiling

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) return 0;
  const base64 = dataUrl.slice(commaIdx + 1);
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

let cachedWebpSupport: boolean | null = null;

function supportsCanvasWebp(): boolean {
  if (cachedWebpSupport !== null) return cachedWebpSupport;
  if (typeof document === "undefined") return false;
  try {
    const testCanvas = document.createElement("canvas");
    testCanvas.width = 1;
    testCanvas.height = 1;
    cachedWebpSupport = testCanvas.toDataURL("image/webp").startsWith("data:image/webp");
  } catch {
    cachedWebpSupport = false;
  }
  return cachedWebpSupport;
}

/**
 * Encodes an already-rendered canvas to compressed WebP (or JPEG fallback),
 * stepping quality down cleanly if the payload exceeds `maxBytes`.
 */
export function encodeCanvasCompressed(
  canvas: HTMLCanvasElement,
  options: Pick<ImageCompressionOptions, "quality" | "maxBytes"> = {}
): CompressedImageResult {
  const initialQuality = options.quality ?? DEFAULT_QUALITY;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const mimeType: "image/webp" | "image/jpeg" = supportsCanvasWebp()
    ? "image/webp"
    : "image/jpeg";

  const qualitySteps = Array.from(
    new Set([initialQuality, 0.74, 0.66, 0.58, 0.5].filter((q) => q <= initialQuality))
  );

  let bestDataUrl = canvas.toDataURL(mimeType, initialQuality);
  let bestBytes = estimateDataUrlBytes(bestDataUrl);

  for (const quality of qualitySteps) {
    const candidate = canvas.toDataURL(mimeType, quality);
    const bytes = estimateDataUrlBytes(candidate);
    bestDataUrl = candidate;
    bestBytes = bytes;
    if (bytes <= maxBytes) {
      break;
    }
  }

  return {
    dataUrl: bestDataUrl,
    width: canvas.width,
    height: canvas.height,
    bytes: bestBytes,
    mimeType,
  };
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image file."));
    img.src = src;
  });
}

function drawScaledToCanvas(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  options: ImageCompressionOptions
): HTMLCanvasElement {
  const maxWidth = options.maxWidth ?? DEFAULT_MAX_WIDTH;
  const maxHeight = options.maxHeight ?? DEFAULT_MAX_HEIGHT;

  const scale = Math.min(1, maxWidth / Math.max(1, srcWidth), maxHeight / Math.max(1, srcHeight));
  const targetWidth = Math.max(1, Math.round(srcWidth * scale));
  const targetHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to initialize 2D canvas context.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  if (options.backgroundFill || !supportsCanvasWebp()) {
    ctx.fillStyle = options.backgroundFill ?? "#ffffff";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }

  ctx.drawImage(source, 0, 0, targetWidth, targetHeight);
  return canvas;
}

/**
 * Compresses any browser image File/Blob into a resized, bucket-ready WebP/JPEG data URL.
 */
export async function compressImageFile(
  file: Blob,
  options: ImageCompressionOptions = {}
): Promise<CompressedImageResult> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      try {
        const canvas = drawScaledToCanvas(bitmap, bitmap.width, bitmap.height, options);
        return encodeCanvasCompressed(canvas, options);
      } finally {
        bitmap.close();
      }
    } catch {
      // Fall back to HTMLImageElement decoding below
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    const canvas = drawScaledToCanvas(
      img,
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      options
    );
    return encodeCanvasCompressed(canvas, options);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Compresses an existing `data:` URL (e.g., Microlink PNG or Playwright JPEG snapshot)
 * into a resized, bucket-ready WebP/JPEG data URL.
 */
export async function compressImageDataUrl(
  dataUrl: string,
  options: ImageCompressionOptions = {}
): Promise<CompressedImageResult> {
  const img = await loadHtmlImage(dataUrl);
  const canvas = drawScaledToCanvas(
    img,
    img.naturalWidth || img.width,
    img.naturalHeight || img.height,
    options
  );
  return encodeCanvasCompressed(canvas, options);
}
