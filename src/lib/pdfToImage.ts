import { encodeCanvasCompressed, type CompressedImageResult } from "./imageCompression";

/**
 * Renders the first page of a PDF File to a crisp, compressed WebP/JPEG data URL in the browser.
 * Dynamically imports pdfjs-dist so it never executes during Next.js SSR/prerender.
 */
export async function convertPdfFirstPageToImage(
  file: File,
  targetWidth = 1400
): Promise<CompressedImageResult> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  try {
    const page = await pdf.getPage(1);
    const baseViewport = page.getViewport({ scale: 1 });
    const scale = Math.min(2.2, Math.max(1, targetWidth / baseViewport.width));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Unable to initialize 2D canvas context.");
    }

    // Fill crisp white background before rendering transparent PDF pages
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvas,
      canvasContext: context,
      viewport,
    }).promise;

    return encodeCanvasCompressed(canvas, {
      quality: 0.82,
      maxBytes: 400 * 1024,
    });
  } finally {
    await loadingTask.destroy();
  }
}
