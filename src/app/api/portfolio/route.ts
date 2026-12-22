import { NextResponse } from "next/server";
import {
  INITIAL_BUSINESS_CARD,
  INITIAL_CONTACT,
  INITIAL_CV,
  PROFILE,
  type IconKey,
} from "@/data/portfolio";
import { normalizeEducationStatus } from "@/lib/educationUtils";
import {
  formatLongMonthBulletYear,
  formatShortMonthYear,
} from "@/lib/experienceUtils";
import type { PortfolioState } from "@/lib/portfolioTypes";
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

export async function GET() {
  if (!isSupabaseConfigured) {
    return NextResponse.json(
      { source: "seed", state: null },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const client = createScopedSupabaseClient();
  if (!client) {
    return NextResponse.json(
      { source: "seed", state: null },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const [profileRes, stackRes, eduRes, expRes, certRes, projRes, contactRes, cardRes] =
    await Promise.all([
    client
      .from("portfolio_profile")
      .select("*")
      .eq("id", 1)
      .maybeSingle(),
    client
      .from("tech_stack")
      .select("name")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    client
      .from("education_history")
      .select("id, school_name, strand_course, status, start_year, end_year")
      .order("start_year", { ascending: false })
      .order("created_at", { ascending: false }),
    client
      .from("work_experiences")
      .select("id, role, company, start_month, end_month, is_current, details")
      .order("is_current", { ascending: false })
      .order("start_month", { ascending: false }),
    client
      .from("certifications")
      .select(
        "id, title, issued_by, issued_month, details, icon_key, show_verified_badge, image_url, image_storage_path, image_source"
      )
      .order("issued_month", { ascending: false })
      .order("created_at", { ascending: false }),
    client
      .from("projects")
      .select(
        "id, system_name, issued_month, details, visit_url, github_url, tech_stack, icon_key, snapshot_url, snapshot_storage_path, snapshot_source"
      )
      .order("issued_month", { ascending: false })
      .order("created_at", { ascending: false }),
    client
      .from("contact_settings")
      .select("contact_email, mobile_number, linkedin_url, github_url, facebook_url")
      .eq("id", 1)
      .maybeSingle(),
    client
      .from("business_card")
      .select("avatar_url, avatar_storage_path, job_title, company_name, qr_url")
      .eq("id", 1)
      .maybeSingle(),
  ]);

  const partial: Partial<PortfolioState> = {};

  if (!profileRes.error && profileRes.data) {
    if (profileRes.data.full_name) {
      partial.profileName = String(profileRes.data.full_name).trim() || PROFILE.name;
    }
    partial.cvFile = {
      name: profileRes.data.cv_filename || INITIAL_CV.name,
      url: profileRes.data.cv_url ?? null,
      storagePath: profileRes.data.cv_storage_path ?? null,
      size: typeof profileRes.data.cv_size === "number" ? profileRes.data.cv_size : undefined,
      updatedAt: formatUpdatedDateIso(profileRes.data.updated_at),
    };
  }

  if (!stackRes.error && Array.isArray(stackRes.data)) {
    partial.coreStack = stackRes.data.map((row) => String(row.name));
  }

  if (!eduRes.error && Array.isArray(eduRes.data)) {
    partial.education = eduRes.data.map((row) => {
      const status = normalizeEducationStatus(row.status);
      return {
        id: String(row.id),
        schoolName: String(row.school_name),
        strandCourse: String(row.strand_course),
        status,
        startYear: Number(row.start_year),
        endYear: status === "In-progress" || row.end_year == null ? null : Number(row.end_year),
      };
    });
  }

  if (!expRes.error && Array.isArray(expRes.data)) {
    partial.experiences = expRes.data.map((row) => ({
      id: String(row.id),
      role: String(row.role),
      company: String(row.company),
      startDate: String(row.start_month),
      endDate: row.end_month ? String(row.end_month) : null,
      current: Boolean(row.is_current),
      description: String(row.details),
    }));
  }

  if (!certRes.error && Array.isArray(certRes.data)) {
    partial.certifications = certRes.data.map((row) => {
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

  if (!projRes.error && Array.isArray(projRes.data)) {
    partial.projects = projRes.data.map((row) => {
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

  if (!contactRes.error && contactRes.data) {
    partial.contact = {
      email: String(contactRes.data.contact_email || INITIAL_CONTACT.email),
      phone: String(contactRes.data.mobile_number || INITIAL_CONTACT.phone),
      socials: {
        linkedin: String(contactRes.data.linkedin_url ?? ""),
        github: String(contactRes.data.github_url ?? ""),
        facebook: String(contactRes.data.facebook_url ?? ""),
      },
    };
  }

  if (!cardRes.error && cardRes.data) {
    partial.businessCard = {
      avatarUrl: cardRes.data.avatar_url ? String(cardRes.data.avatar_url) : null,
      avatarStoragePath: cardRes.data.avatar_storage_path
        ? String(cardRes.data.avatar_storage_path)
        : null,
      jobTitle: String(cardRes.data.job_title ?? INITIAL_BUSINESS_CARD.jobTitle),
      companyName: String(cardRes.data.company_name ?? ""),
      qrUrl: cardRes.data.qr_url ? String(cardRes.data.qr_url) : null,
    };
  }

  return NextResponse.json(
    { source: "supabase", state: partial },
    { headers: { "Cache-Control": "no-store" } }
  );
}
