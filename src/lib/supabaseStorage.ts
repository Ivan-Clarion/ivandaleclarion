import { getSupabaseClient } from "./supabase";

export const PORTFOLIO_BUCKET = "portfolio-assets";

export type AssetFolder = "cv" | "certificates" | "projects" | "business-card";

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-");
}

function getExtensionFromMime(mime: string): string {
  switch (mime) {
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "application/pdf":
      return "pdf";
    default:
      return "jpg";
  }
}

export function dataUrlToFile(dataUrl: string, prefix: string): File {
  const [header, base64Data] = dataUrl.split(",");
  const mimeMatch = /data:([^;]+);base64/i.exec(header ?? "");
  const mimeType = mimeMatch?.[1] ?? "image/jpeg";
  const binary = atob(base64Data ?? "");
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const ext = getExtensionFromMime(mimeType);
  return new File([bytes], `${sanitizeFilename(prefix)}.${ext}`, { type: mimeType });
}

export async function uploadPortfolioAsset(
  file: File,
  folder: AssetFolder
): Promise<{ publicUrl: string; storagePath: string }> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error("Supabase is not configured.");
  }

  const safeName = sanitizeFilename(file.name || `asset-${Date.now()}`);
  const uniqueId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const storagePath = `${folder}/${uniqueId}-${safeName}`;

  const { error: uploadError } = await client.storage
    .from(PORTFOLIO_BUCKET)
    .upload(storagePath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || undefined,
    });

  if (uploadError) {
    throw new Error(`Storage upload failed: ${uploadError.message}`);
  }

  const { data } = client.storage.from(PORTFOLIO_BUCKET).getPublicUrl(storagePath);
  return {
    publicUrl: data.publicUrl,
    storagePath,
  };
}

export async function deletePortfolioAsset(storagePath?: string | null): Promise<void> {
  if (!storagePath) return;
  const client = getSupabaseClient();
  if (!client) return;

  await client.storage.from(PORTFOLIO_BUCKET).remove([storagePath]);
}
