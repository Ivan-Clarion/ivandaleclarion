function cleanEnv(value?: string): string {
  if (!value) return "";
  return value.trim().replace(/^["']|["']$/g, "").trim();
}

// Explicit static process.env reads so Next.js inlines NEXT_PUBLIC_* into client bundles.
// Also supports Supabase's newer publishable key names and server-only fallbacks on Vercel.
export const supabaseUrl =
  cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL) ||
  cleanEnv(process.env.SUPABASE_URL);

export const supabaseAnonKey =
  cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
  cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ||
  cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY) ||
  cleanEnv(process.env.SUPABASE_ANON_KEY) ||
  cleanEnv(process.env.SUPABASE_PUBLISHABLE_KEY);

function isValidHttpUrl(value: string): boolean {
  if (!value || value.includes("your-project-ref")) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const isSupabaseConfigured =
  isValidHttpUrl(supabaseUrl) &&
  supabaseAnonKey.length > 0 &&
  !supabaseAnonKey.includes("your-supabase-anon-key");

/**
 * Lightweight zero-dependency check for whether the browser has an existing
 * Supabase auth session or auth redirect parameters, allowing anonymous
 * visitors to skip downloading/booting @supabase/supabase-js on initial load.
 */
export function hasStoredSupabaseSession(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (window.location.hash.includes("access_token=") || window.location.search.includes("code=")) {
      return true;
    }
    if (
      window.localStorage.getItem("idc-portfolio-auth-cache-v1") ||
      window.localStorage.getItem("idc-portfolio-admin-uid")
    ) {
      return true;
    }
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith("sb-") && key.endsWith("-auth-token")) {
        return true;
      }
    }
  } catch {
    // Ignore storage access restrictions
  }
  return false;
}
