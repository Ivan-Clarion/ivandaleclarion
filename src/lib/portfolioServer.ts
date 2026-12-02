import { cacheLife, cacheTag } from "next/cache";
import {
  CERTIFICATIONS,
  EXPERIENCES,
  INITIAL_CONTACT,
  INITIAL_CV,
  PROFILE,
  PROJECTS,
  type CertificationItem,
  type ContactInfo,
  type CvFileInfo,
  type ExperienceItem,
  type IconKey,
  type ProjectItem,
} from "@/data/portfolio";
import {
  formatLongMonthBulletYear,
  formatShortMonthYear,
} from "@/lib/experienceUtils";
import {
  DEFAULT_PORTFOLIO_STATE,
  PORTFOLIO_CACHE_TAGS,
  type InitialPortfolioPayload,
} from "@/lib/portfolioTypes";
import { createScopedSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

function summarizeDescription(details: string): string {
  const trimmed = details.trim();
  return trimmed.length > 140 ? `${trimmed.slice(0, 137).trimEnd()}...` : trimmed;
}

function formatUpdatedDateIso(iso?: string | null): string | undefined {
  if (!iso) return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return undefined;
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const year = Number(match[1]);
  if (monthIdx < 0 || monthIdx > 11) return undefined;
  return `${months[monthIdx]} ${day}, ${year}`;
}

export async function getCachedProfile(): Promise<CvFileInfo> {
  "use cache";
  cacheLife("minutes");
  cacheTag(PORTFOLIO_CACHE_TAGS.profile);

  const client = createScopedSupabaseClient();
  if (!client) return INITIAL_CV;

  const { data, error } = await client
    .from("portfolio_profile")
    .select("cv_filename, cv_url, cv_storage_path, cv_size, updated_at")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    console.error("[portfolioServer] portfolio_profile query failed:", error.message);
    return INITIAL_CV;
  }
  if (!data) return INITIAL_CV;

  return {
    name: data.cv_filename || INITIAL_CV.name,
    url: data.cv_url ?? null,
    storagePath: data.cv_storage_path ?? null,
    size: typeof data.cv_size === "number" ? data.cv_size : undefined,
    updatedAt: formatUpdatedDateIso(data.updated_at),
  };
}

export async function getCachedTechStack(): Promise<string[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(PORTFOLIO_CACHE_TAGS.stack);

  const client = createScopedSupabaseClient();
  if (!client) return PROFILE.coreStack;

  const { data, error } = await client
    .from("tech_stack")
    .select("name")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    console.error("[portfolioServer] tech_stack query failed:", error.message);
    return PROFILE.coreStack;
  }
  if (!Array.isArray(data)) return PROFILE.coreStack;
  return data.map((row) => String(row.name));
}

export async function getCachedExperiences(): Promise<ExperienceItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(PORTFOLIO_CACHE_TAGS.experiences);

  const client = createScopedSupabaseClient();
  if (!client) return EXPERIENCES;

  const { data, error } = await client
    .from("work_experiences")
    .select("id, role, company, start_month, end_month, is_current, details")
    .order("is_current", { ascending: false })
    .order("start_month", { ascending: false });

  if (error) {
    console.error("[portfolioServer] work_experiences query failed:", error.message);
    return EXPERIENCES;
  }
  if (!Array.isArray(data)) return EXPERIENCES;

  return data.map((row) => ({
    id: String(row.id),
    role: String(row.role),
    company: String(row.company),
    startDate: String(row.start_month),
    endDate: row.end_month ? String(row.end_month) : null,
    current: Boolean(row.is_current),
    description: String(row.details),
  }));
}

export async function getCachedCertifications(): Promise<CertificationItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(PORTFOLIO_CACHE_TAGS.certifications);

  const client = createScopedSupabaseClient();
  if (!client) return CERTIFICATIONS;

  const { data, error } = await client
    .from("certifications")
    .select(
      "id, title, issued_by, issued_month, details, icon_key, show_verified_badge, image_url, image_storage_path, image_source"
    )
    .order("issued_month", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[portfolioServer] certifications query failed:", error.message);
    return CERTIFICATIONS;
  }
  if (!Array.isArray(data)) return CERTIFICATIONS;

  return data.map((row) => {
    const issuedMonth = String(row.issued_month);
    return {
      id: String(row.id),
      title: String(row.title),
      issuer: String(row.issued_by),
      issuedMonth,
      date: formatShortMonthYear(issuedMonth),
      details: String(row.details),
      icon: (row.icon_key as IconKey) || "cloud",
      url: "#",
      verified: Boolean(row.show_verified_badge),
      image: row.image_url ? String(row.image_url) : undefined,
      imageStoragePath: row.image_storage_path ? String(row.image_storage_path) : null,
      imageSource:
        row.image_source === "pdf" || row.image_source === "image"
          ? row.image_source
          : null,
    };
  });
}

export async function getCachedProjects(): Promise<ProjectItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(PORTFOLIO_CACHE_TAGS.projects);

  const client = createScopedSupabaseClient();
  if (!client) return PROJECTS;

  const { data, error } = await client
    .from("projects")
    .select(
      "id, system_name, issued_month, details, visit_url, github_url, tech_stack, icon_key, snapshot_url, snapshot_storage_path, snapshot_source"
    )
    .order("issued_month", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[portfolioServer] projects query failed:", error.message);
    return PROJECTS;
  }
  if (!Array.isArray(data)) return PROJECTS;

  return data.map((row) => {
    const issuedMonth = String(row.issued_month);
    const fullDetails = String(row.details);
    return {
      id: String(row.id),
      title: String(row.system_name),
      issuedMonth,
      date: formatLongMonthBulletYear(issuedMonth),
      description: summarizeDescription(fullDetails),
      details: fullDetails,
      icon: (row.icon_key as IconKey) || "code2",
      url: "#",
      techStack: Array.isArray(row.tech_stack) ? row.tech_stack.map(String) : [],
      liveUrl: row.visit_url ? String(row.visit_url) : "https://example.com",
      githubUrl: row.github_url ? String(row.github_url) : "https://github.com",
      image: row.snapshot_url ? String(row.snapshot_url) : undefined,
      snapshotStoragePath: row.snapshot_storage_path
        ? String(row.snapshot_storage_path)
        : null,
      snapshotSource:
        row.snapshot_source === "auto_capture" || row.snapshot_source === "upload"
          ? row.snapshot_source
          : null,
    };
  });
}

export async function getCachedContact(): Promise<ContactInfo> {
  "use cache";
  cacheLife("minutes");
  cacheTag(PORTFOLIO_CACHE_TAGS.contact);

  const client = createScopedSupabaseClient();
  if (!client) return INITIAL_CONTACT;

  const { data, error } = await client
    .from("contact_settings")
    .select("contact_email, mobile_number, linkedin_url, github_url, facebook_url")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    console.error("[portfolioServer] contact_settings query failed:", error.message);
    return INITIAL_CONTACT;
  }
  if (!data) return INITIAL_CONTACT;

  return {
    email: String(data.contact_email || INITIAL_CONTACT.email),
    phone: String(data.mobile_number || INITIAL_CONTACT.phone),
    socials: {
      linkedin: String(data.linkedin_url ?? ""),
      github: String(data.github_url ?? ""),
      facebook: String(data.facebook_url ?? ""),
    },
  };
}

export async function getCachedInitialPortfolio(): Promise<InitialPortfolioPayload> {
  if (!isSupabaseConfigured) {
    return {
      state: DEFAULT_PORTFOLIO_STATE,
      source: "seed",
    };
  }

  const [cvFile, coreStack, experiences, certifications, projects, contact] =
    await Promise.all([
      getCachedProfile(),
      getCachedTechStack(),
      getCachedExperiences(),
      getCachedCertifications(),
      getCachedProjects(),
      getCachedContact(),
    ]);

  return {
    state: {
      cvFile,
      coreStack,
      experiences,
      certifications,
      projects,
      contact,
    },
    source: "supabase",
  };
}
