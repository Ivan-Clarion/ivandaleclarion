"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  INITIAL_BUSINESS_CARD,
  INITIAL_CONTACT,
  INITIAL_CV,
  PROFILE,
  type BusinessCardInfo,
  type CertificationItem,
  type ContactInfo,
  type CvFileInfo,
  type EducationItem,
  type ExperienceItem,
  type IconKey,
  type ProjectItem,
} from "@/data/portfolio";
import { useAuth } from "@/context/AuthContext";
import { normalizeEducationStatus } from "@/lib/educationUtils";
import {
  formatLongMonthBulletYear,
  formatShortMonthYear,
  getCurrentYearMonth,
} from "@/lib/experienceUtils";
import {
  CLIENT_CACHE_TTL_MS,
  createPortfolioStore,
  readClientCache,
  writeClientCache,
  type LoadingSlices,
  type PortfolioStore,
} from "@/lib/portfolioStore";
import {
  PORTFOLIO_CACHE_TAGS,
  type AddCertificationInput,
  type AddEducationInput,
  type AddProjectInput,
  type InitialPortfolioPayload,
  type PortfolioCacheTag,
  type PortfolioState,
  type UpdateBusinessCardInput,
} from "@/lib/portfolioTypes";
import { isSupabaseConfigured } from "@/lib/supabaseConfig";

async function loadSupabaseClient() {
  if (!isSupabaseConfigured) return null;
  const { getSupabaseClient } = await import("@/lib/supabase");
  return getSupabaseClient();
}

async function loadSupabaseStorage() {
  return import("@/lib/supabaseStorage");
}

export type {
  AddCertificationInput,
  AddEducationInput,
  AddProjectInput,
  UpdateBusinessCardInput,
};

export interface PortfolioActions {
  isSupabaseReady: boolean;
  refreshPortfolio: (force?: boolean) => Promise<void>;
  replaceCvFile: (file: File) => Promise<void>;
  addTechStackItems: (items: string[]) => Promise<void>;
  removeTechStackItem: (tech: string) => Promise<void>;
  addEducation: (item: AddEducationInput) => Promise<EducationItem>;
  updateEducation: (id: string, item: AddEducationInput) => Promise<EducationItem>;
  deleteEducation: (id: string) => Promise<void>;
  addExperience: (item: Omit<ExperienceItem, "id">) => Promise<void>;
  deleteExperience: (id: string) => Promise<void>;
  addCertification: (item: AddCertificationInput) => Promise<void>;
  updateCertification: (id: string, item: AddCertificationInput) => Promise<CertificationItem>;
  deleteCertification: (id: string) => Promise<void>;
  addProject: (item: AddProjectInput) => Promise<void>;
  updateProject: (id: string, item: AddProjectInput) => Promise<ProjectItem>;
  deleteProject: (id: string) => Promise<void>;
  updateContact: (next: ContactInfo) => Promise<void>;
  updateBusinessCard: (input: UpdateBusinessCardInput) => Promise<BusinessCardInfo>;
}

interface PortfolioStoreContextValue {
  store: PortfolioStore;
  actions: PortfolioActions;
}

const PortfolioStoreContext = createContext<PortfolioStoreContextValue | undefined>(
  undefined
);

function summarizeDescription(details: string): string {
  const trimmed = details.trim();
  return trimmed.length > 140 ? `${trimmed.slice(0, 137).trimEnd()}...` : trimmed;
}

function formatUpdatedDate(iso?: string | null): string | undefined {
  if (!iso) return undefined;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

async function fetchServerPortfolioFallback(): Promise<Partial<PortfolioState> | null> {
  try {
    const response = await fetch("/api/portfolio", { cache: "no-store" });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      source?: string;
      state?: Partial<PortfolioState> | null;
    };
    if (payload.source === "supabase" && payload.state) {
      return payload.state;
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchLiveSupabaseSnapshot(): Promise<Partial<PortfolioState> | null> {
  const client = await loadSupabaseClient();
  if (!client) {
    return fetchServerPortfolioFallback();
  }

  const [profileRes, stackRes, eduRes, expRes, certRes, projRes, contactRes, cardRes] =
    await Promise.all([
    client.from("portfolio_profile").select("*").eq("id", 1).maybeSingle(),
    client
      .from("tech_stack")
      .select("id, name, sort_order")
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
    client.from("contact_settings").select("*").eq("id", 1).maybeSingle(),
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
      updatedAt: formatUpdatedDate(profileRes.data.updated_at),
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
          row.image_source === "pdf" || row.image_source === "image" ? row.image_source : null,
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

  return partial;
}

interface PortfolioProviderProps {
  initialData?: InitialPortfolioPayload;
  children: ReactNode;
}

export function PortfolioProvider({ initialData, children }: PortfolioProviderProps) {
  const { accessToken, isAdmin, getFreshAccessToken } = useAuth();
  const accessTokenRef = useRef<string | null>(accessToken);
  const getFreshAccessTokenRef = useRef(getFreshAccessToken);
  useEffect(() => {
    accessTokenRef.current = accessToken;
  }, [accessToken]);
  useEffect(() => {
    getFreshAccessTokenRef.current = getFreshAccessToken;
  }, [getFreshAccessToken]);

  const initialSource = initialData?.source ?? "seed";
  const needsColdClientFetch = isSupabaseConfigured && initialSource !== "supabase";

  // Request-isolated on SSR, stable singleton for the entire browser session
  const [store] = useState<PortfolioStore>(() =>
    createPortfolioStore(initialData, needsColdClientFetch)
  );

  const revalidateServerTag = useCallback((tag: PortfolioCacheTag) => {
    if (!isSupabaseConfigured) return;

    void (async () => {
      const token =
        (await getFreshAccessTokenRef.current()) ?? accessTokenRef.current;
      if (!token) return;

      await fetch("/api/revalidate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ tags: [tag] }),
      });
    })().catch(() => {
      // Non-blocking background server cache revalidation
    });
  }, []);

  const refreshPortfolio = useCallback(
    async (force = false) => {
      if (!isSupabaseConfigured) return;

      const existingCache = readClientCache();
      const cacheIsFresh =
        existingCache !== null &&
        existingCache.source === "supabase" &&
        Date.now() - existingCache.cachedAt < CLIENT_CACHE_TTL_MS;

      if (!force && cacheIsFresh) {
        store.setLoading(false);
        return;
      }

      const showSkeleton = !existingCache && initialSource !== "supabase";
      if (showSkeleton) {
        store.setLoading(true);
      }

      try {
        const snapshot = await fetchLiveSupabaseSnapshot();
        if (snapshot) {
          // Diffs per slice & preserves references for unchanged cards — zero unnecessary re-renders
          store.mergeSnapshot(snapshot, { persist: true, source: "supabase" });
        }
      } finally {
        store.setLoading(false);
      }
    },
    [store, initialSource]
  );

  // Client cache sync + zero-rerender background diff against live Supabase
  useEffect(() => {
    const cached = readClientCache();
    let active = true;

    if (!isSupabaseConfigured) {
      // Fallback: if server runtime has Supabase env vars (e.g. SUPABASE_URL / SUPABASE_ANON_KEY on Vercel),
      // fetch live public data through /api/portfolio.
      void fetchServerPortfolioFallback().then((snapshot) => {
        if (!active) return;
        if (snapshot) {
          store.mergeSnapshot(snapshot, { persist: true, source: "supabase" });
        } else if (!cached) {
          writeClientCache(store.getState(), "seed");
        }
        store.setLoading(false);
      });

      return () => {
        active = false;
      };
    }

    // 1. Server already prerendered live Supabase data (with tag-based on-demand revalidation):
    //    persist immediately as client cache without downloading @supabase/supabase-js for anonymous visitors.
    if (initialSource === "supabase") {
      writeClientCache(store.getState(), "supabase");
      store.setLoading(false);

      return () => {
        active = false;
      };
    }

    // 2. Fallback when initialData did not come from Supabase (cold client load):
    if (cached && cached.source === "supabase") {
      store.mergeSnapshot(cached.state, { persist: false, source: "supabase" });
      store.setLoading(false);
    }

    void refreshPortfolio(true);

    return () => {
      active = false;
    };
  }, [store, initialSource, refreshPortfolio]);

  // When an admin signs in, silently sync live DB state so edits always start from latest rows
  useEffect(() => {
    if (!isAdmin || !isSupabaseConfigured) return;
    let active = true;

    void fetchLiveSupabaseSnapshot().then((snapshot) => {
      if (!active || !snapshot) return;
      store.mergeSnapshot(snapshot, { persist: true, source: "supabase" });
    });

    return () => {
      active = false;
    };
  }, [isAdmin, store]);

  const replaceCvFile = useCallback(
    async (file: File) => {
      const client = await loadSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      const { deletePortfolioAsset, uploadPortfolioAsset } = await loadSupabaseStorage();
      const previousPath = store.getSlice("cvFile").storagePath;
      const uploaded = await uploadPortfolioAsset(file, "cv");

      const basePayload = {
        id: 1,
        cv_filename: file.name,
        cv_url: uploaded.publicUrl,
        cv_storage_path: uploaded.storagePath,
      };

      let upsertRes = await client
        .from("portfolio_profile")
        .upsert({ ...basePayload, cv_size: file.size }, { onConflict: "id" })
        .select("*")
        .single();

      // Gracefully handle older portfolio_profile tables that don't yet have the optional cv_size column
      if (
        upsertRes.error &&
        (upsertRes.error.code === "42703" || upsertRes.error.message.includes("cv_size"))
      ) {
        upsertRes = await client
          .from("portfolio_profile")
          .upsert(basePayload, { onConflict: "id" })
          .select("*")
          .single();
      }

      const { data, error } = upsertRes;

      if (error || !data) {
        await deletePortfolioAsset(uploaded.storagePath);
        throw new Error(error?.message ?? "Failed to update CV record.");
      }

      if (previousPath && previousPath !== uploaded.storagePath) {
        void deletePortfolioAsset(previousPath);
      }

      store.setSlice(
        "cvFile",
        {
          name: data.cv_filename || file.name,
          url: data.cv_url ?? uploaded.publicUrl,
          storagePath: data.cv_storage_path ?? uploaded.storagePath,
          size: typeof data.cv_size === "number" ? data.cv_size : file.size,
          updatedAt: formatUpdatedDate(data.updated_at),
        },
        { source: "supabase" }
      );
      revalidateServerTag(PORTFOLIO_CACHE_TAGS.profile);
    },
    [store, revalidateServerTag]
  );

  const addTechStackItems = useCallback(
    async (items: string[]) => {
      const client = await loadSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      const currentStack = store.getSlice("coreStack");
      const existingLower = new Set(currentStack.map((t) => t.toLowerCase()));
      const additions: string[] = [];

      for (const raw of items) {
        const trimmed = raw.trim();
        if (!trimmed) continue;
        const lower = trimmed.toLowerCase();
        if (!existingLower.has(lower)) {
          existingLower.add(lower);
          additions.push(trimmed);
        }
      }
      if (additions.length === 0) return;

      const baseOrder = currentStack.length;
      const payload = additions.map((name, idx) => ({
        name,
        sort_order: baseOrder + idx,
      }));

      const { error } = await client.from("tech_stack").insert(payload);
      if (error) throw new Error(error.message);

      store.setSlice("coreStack", (prev) => [...prev, ...additions], {
        source: "supabase",
      });
      revalidateServerTag(PORTFOLIO_CACHE_TAGS.stack);
    },
    [store, revalidateServerTag]
  );

  const removeTechStackItem = useCallback(
    async (tech: string) => {
      const client = await loadSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      const { error } = await client.from("tech_stack").delete().eq("name", tech);
      if (error) throw new Error(error.message);

      store.setSlice(
        "coreStack",
        (prev) => prev.filter((item) => item !== tech),
        { source: "supabase" }
      );
      revalidateServerTag(PORTFOLIO_CACHE_TAGS.stack);
    },
    [store, revalidateServerTag]
  );

  const addEducation = useCallback(
    async (item: AddEducationInput): Promise<EducationItem> => {
      const client = await loadSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      const normalizedEndYear = item.status === "In-progress" ? null : item.endYear;
      const { data, error } = await client
        .from("education_history")
        .insert({
          school_name: item.schoolName,
          strand_course: item.strandCourse,
          status: item.status,
          start_year: item.startYear,
          end_year: normalizedEndYear,
        })
        .select("id, school_name, strand_course, status, start_year, end_year")
        .single();

      if (error || !data) {
        throw new Error(error?.message ?? "Failed to save education entry.");
      }

      const status = normalizeEducationStatus(data.status);
      const inserted: EducationItem = {
        id: String(data.id),
        schoolName: String(data.school_name),
        strandCourse: String(data.strand_course),
        status,
        startYear: Number(data.start_year),
        endYear: status === "In-progress" || data.end_year == null ? null : Number(data.end_year),
      };

      store.setSlice("education", (prev) => [inserted, ...prev], {
        source: "supabase",
      });
      revalidateServerTag(PORTFOLIO_CACHE_TAGS.education);
      return inserted;
    },
    [store, revalidateServerTag]
  );

  const updateEducation = useCallback(
    async (id: string, item: AddEducationInput): Promise<EducationItem> => {
      const client = await loadSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      const normalizedEndYear = item.status === "In-progress" ? null : item.endYear;
      const { data, error } = await client
        .from("education_history")
        .update({
          school_name: item.schoolName,
          strand_course: item.strandCourse,
          status: item.status,
          start_year: item.startYear,
          end_year: normalizedEndYear,
        })
        .eq("id", id)
        .select("id, school_name, strand_course, status, start_year, end_year")
        .single();

      if (error || !data) {
        throw new Error(error?.message ?? "Failed to update education entry.");
      }

      const status = normalizeEducationStatus(data.status);
      const updated: EducationItem = {
        id: String(data.id),
        schoolName: String(data.school_name),
        strandCourse: String(data.strand_course),
        status,
        startYear: Number(data.start_year),
        endYear: status === "In-progress" || data.end_year == null ? null : Number(data.end_year),
      };

      store.setSlice(
        "education",
        (prev) => prev.map((edu) => (edu.id === id ? updated : edu)),
        { source: "supabase" }
      );
      revalidateServerTag(PORTFOLIO_CACHE_TAGS.education);
      return updated;
    },
    [store, revalidateServerTag]
  );

  const deleteEducation = useCallback(
    async (id: string) => {
      const client = await loadSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      const { error } = await client.from("education_history").delete().eq("id", id);
      if (error) throw new Error(error.message);

      store.setSlice(
        "education",
        (prev) => prev.filter((edu) => edu.id !== id),
        { source: "supabase" }
      );
      revalidateServerTag(PORTFOLIO_CACHE_TAGS.education);
    },
    [store, revalidateServerTag]
  );

  const addExperience = useCallback(
    async (item: Omit<ExperienceItem, "id">) => {
      const client = await loadSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      const { data, error } = await client
        .from("work_experiences")
        .insert({
          role: item.role,
          company: item.company,
          start_month: item.startDate,
          end_month: item.current ? null : item.endDate,
          is_current: Boolean(item.current),
          details: item.description,
        })
        .select("id, role, company, start_month, end_month, is_current, details")
        .single();

      if (error || !data) {
        throw new Error(error?.message ?? "Failed to save work experience.");
      }

      const inserted: ExperienceItem = {
        id: String(data.id),
        role: String(data.role),
        company: String(data.company),
        startDate: String(data.start_month),
        endDate: data.end_month ? String(data.end_month) : null,
        current: Boolean(data.is_current),
        description: String(data.details),
      };

      store.setSlice("experiences", (prev) => [inserted, ...prev], {
        source: "supabase",
      });
      revalidateServerTag(PORTFOLIO_CACHE_TAGS.experiences);
    },
    [store, revalidateServerTag]
  );

  const deleteExperience = useCallback(
    async (id: string) => {
      const client = await loadSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      const { error } = await client.from("work_experiences").delete().eq("id", id);
      if (error) throw new Error(error.message);

      store.setSlice(
        "experiences",
        (prev) => prev.filter((exp) => exp.id !== id),
        { source: "supabase" }
      );
      revalidateServerTag(PORTFOLIO_CACHE_TAGS.experiences);
    },
    [store, revalidateServerTag]
  );

  const addCertification = useCallback(
    async (input: AddCertificationInput) => {
      const client = await loadSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      const { dataUrlToFile, deletePortfolioAsset, uploadPortfolioAsset } =
        await loadSupabaseStorage();
      let imageUrl: string | null = null;
      let storagePath: string | null = null;

      if (input.image) {
        if (input.image.startsWith("data:")) {
          const file = dataUrlToFile(input.image, input.title || "certificate");
          const uploaded = await uploadPortfolioAsset(file, "certificates");
          imageUrl = uploaded.publicUrl;
          storagePath = uploaded.storagePath;
        } else if (input.image.startsWith("blob:")) {
          throw new Error("Certificate image must finish compressing before saving.");
        } else {
          imageUrl = input.image;
        }
      }

      const issuedMonth = input.issuedMonth || getCurrentYearMonth();
      const { data, error } = await client
        .from("certifications")
        .insert({
          title: input.title,
          issued_by: input.issuer,
          issued_month: issuedMonth,
          details: input.details,
          icon_key: input.icon,
          show_verified_badge: input.verified,
          image_url: imageUrl,
          image_storage_path: storagePath,
          image_source: imageUrl ? (input.imageSource ?? "image") : null,
        })
        .select(
          "id, title, issued_by, issued_month, details, icon_key, show_verified_badge, image_url, image_storage_path, image_source"
        )
        .single();

      if (error || !data) {
        if (storagePath) await deletePortfolioAsset(storagePath);
        throw new Error(error?.message ?? "Failed to save certification.");
      }

      const inserted: CertificationItem = {
        id: String(data.id),
        title: String(data.title),
        issuer: String(data.issued_by),
        issuedMonth: String(data.issued_month),
        date: formatShortMonthYear(String(data.issued_month)),
        details: String(data.details),
        icon: (data.icon_key as IconKey) || "cloud",
        url: "#",
        verified: Boolean(data.show_verified_badge),
        image: data.image_url ? String(data.image_url) : undefined,
        imageStoragePath: data.image_storage_path ? String(data.image_storage_path) : null,
        imageSource:
          data.image_source === "pdf" || data.image_source === "image"
            ? data.image_source
            : null,
      };

      store.setSlice("certifications", (prev) => [inserted, ...prev], {
        source: "supabase",
      });
      revalidateServerTag(PORTFOLIO_CACHE_TAGS.certifications);
    },
    [store, revalidateServerTag]
  );

  const updateCertification = useCallback(
    async (id: string, input: AddCertificationInput): Promise<CertificationItem> => {
      const client = await loadSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      const { dataUrlToFile, deletePortfolioAsset, uploadPortfolioAsset } =
        await loadSupabaseStorage();
      const existing = store.getSlice("certifications").find((cert) => cert.id === id);
      const previousStoragePath = existing?.imageStoragePath ?? null;

      let imageUrl: string | null = null;
      let storagePath: string | null = null;
      let newlyUploadedPath: string | null = null;

      if (input.image) {
        if (input.image.startsWith("data:")) {
          const file = dataUrlToFile(input.image, input.title || "certificate");
          const uploaded = await uploadPortfolioAsset(file, "certificates");
          imageUrl = uploaded.publicUrl;
          storagePath = uploaded.storagePath;
          newlyUploadedPath = uploaded.storagePath;
        } else if (input.image.startsWith("blob:")) {
          throw new Error("Certificate image must finish compressing before saving.");
        } else {
          imageUrl = input.image;
          storagePath = existing?.image === input.image ? previousStoragePath : null;
        }
      }

      const issuedMonth = input.issuedMonth || existing?.issuedMonth || getCurrentYearMonth();
      const { data, error } = await client
        .from("certifications")
        .update({
          title: input.title,
          issued_by: input.issuer,
          issued_month: issuedMonth,
          details: input.details,
          icon_key: input.icon,
          show_verified_badge: input.verified,
          image_url: imageUrl,
          image_storage_path: storagePath,
          image_source: imageUrl ? (input.imageSource ?? existing?.imageSource ?? "image") : null,
        })
        .eq("id", id)
        .select(
          "id, title, issued_by, issued_month, details, icon_key, show_verified_badge, image_url, image_storage_path, image_source"
        )
        .single();

      if (error || !data) {
        if (newlyUploadedPath) await deletePortfolioAsset(newlyUploadedPath);
        throw new Error(error?.message ?? "Failed to update certification.");
      }

      if (previousStoragePath && previousStoragePath !== storagePath) {
        void deletePortfolioAsset(previousStoragePath);
      }

      const updated: CertificationItem = {
        id: String(data.id),
        title: String(data.title),
        issuer: String(data.issued_by),
        issuedMonth: String(data.issued_month),
        date: formatShortMonthYear(String(data.issued_month)),
        details: String(data.details),
        icon: (data.icon_key as IconKey) || "cloud",
        url: "#",
        verified: Boolean(data.show_verified_badge),
        image: data.image_url ? String(data.image_url) : undefined,
        imageStoragePath: data.image_storage_path ? String(data.image_storage_path) : null,
        imageSource:
          data.image_source === "pdf" || data.image_source === "image"
            ? data.image_source
            : null,
      };

      store.setSlice(
        "certifications",
        (prev) => prev.map((cert) => (cert.id === id ? updated : cert)),
        { source: "supabase" }
      );
      revalidateServerTag(PORTFOLIO_CACHE_TAGS.certifications);
      return updated;
    },
    [store, revalidateServerTag]
  );

  const deleteCertification = useCallback(
    async (id: string) => {
      const client = await loadSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      const target = store.getSlice("certifications").find((cert) => cert.id === id);
      const { error } = await client.from("certifications").delete().eq("id", id);
      if (error) throw new Error(error.message);

      if (target?.imageStoragePath) {
        const { deletePortfolioAsset } = await loadSupabaseStorage();
        void deletePortfolioAsset(target.imageStoragePath);
      }

      store.setSlice(
        "certifications",
        (prev) => prev.filter((cert) => cert.id !== id),
        { source: "supabase" }
      );
      revalidateServerTag(PORTFOLIO_CACHE_TAGS.certifications);
    },
    [store, revalidateServerTag]
  );

  const addProject = useCallback(
    async (input: AddProjectInput) => {
      const client = await loadSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      const { dataUrlToFile, deletePortfolioAsset, uploadPortfolioAsset } =
        await loadSupabaseStorage();
      let snapshotUrl: string | null = null;
      let storagePath: string | null = null;

      if (input.image) {
        if (input.image.startsWith("data:")) {
          const file = dataUrlToFile(input.image, input.title || "project-snapshot");
          const uploaded = await uploadPortfolioAsset(file, "projects");
          snapshotUrl = uploaded.publicUrl;
          storagePath = uploaded.storagePath;
        } else if (input.image.startsWith("blob:")) {
          throw new Error("Project image must finish compressing before saving.");
        } else {
          snapshotUrl = input.image;
        }
      }

      const issuedMonth = input.issuedMonth || getCurrentYearMonth();
      const { data, error } = await client
        .from("projects")
        .insert({
          system_name: input.title,
          issued_month: issuedMonth,
          details: input.details,
          visit_url: input.liveUrl,
          github_url: input.githubUrl,
          tech_stack: input.techStack,
          icon_key: input.icon,
          snapshot_url: snapshotUrl,
          snapshot_storage_path: storagePath,
          snapshot_source: snapshotUrl ? (input.snapshotSource ?? "upload") : null,
        })
        .select(
          "id, system_name, issued_month, details, visit_url, github_url, tech_stack, icon_key, snapshot_url, snapshot_storage_path, snapshot_source"
        )
        .single();

      if (error || !data) {
        if (storagePath) await deletePortfolioAsset(storagePath);
        throw new Error(error?.message ?? "Failed to save project.");
      }

      const fullDetails = String(data.details);
      const inserted: ProjectItem = {
        id: String(data.id),
        title: String(data.system_name),
        issuedMonth: String(data.issued_month),
        date: formatLongMonthBulletYear(String(data.issued_month)),
        description: summarizeDescription(fullDetails),
        details: fullDetails,
        icon: (data.icon_key as IconKey) || "code2",
        url: "#",
        techStack: Array.isArray(data.tech_stack) ? data.tech_stack.map(String) : [],
        liveUrl: data.visit_url ? String(data.visit_url) : "https://example.com",
        githubUrl: data.github_url ? String(data.github_url) : "https://github.com",
        image: data.snapshot_url ? String(data.snapshot_url) : undefined,
        snapshotStoragePath: data.snapshot_storage_path
          ? String(data.snapshot_storage_path)
          : null,
        snapshotSource:
          data.snapshot_source === "auto_capture" || data.snapshot_source === "upload"
            ? data.snapshot_source
            : null,
      };

      store.setSlice("projects", (prev) => [inserted, ...prev], {
        source: "supabase",
      });
      revalidateServerTag(PORTFOLIO_CACHE_TAGS.projects);
    },
    [store, revalidateServerTag]
  );

  const updateProject = useCallback(
    async (id: string, input: AddProjectInput): Promise<ProjectItem> => {
      const client = await loadSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      const { dataUrlToFile, deletePortfolioAsset, uploadPortfolioAsset } =
        await loadSupabaseStorage();
      const existing = store.getSlice("projects").find((proj) => proj.id === id);
      const previousStoragePath = existing?.snapshotStoragePath ?? null;

      let snapshotUrl: string | null = null;
      let storagePath: string | null = null;
      let newlyUploadedPath: string | null = null;

      if (input.image) {
        if (input.image.startsWith("data:")) {
          const file = dataUrlToFile(input.image, input.title || "project-snapshot");
          const uploaded = await uploadPortfolioAsset(file, "projects");
          snapshotUrl = uploaded.publicUrl;
          storagePath = uploaded.storagePath;
          newlyUploadedPath = uploaded.storagePath;
        } else if (input.image.startsWith("blob:")) {
          throw new Error("Project image must finish compressing before saving.");
        } else {
          snapshotUrl = input.image;
          storagePath = existing?.image === input.image ? previousStoragePath : null;
        }
      }

      const issuedMonth = input.issuedMonth || existing?.issuedMonth || getCurrentYearMonth();
      const { data, error } = await client
        .from("projects")
        .update({
          system_name: input.title,
          issued_month: issuedMonth,
          details: input.details,
          visit_url: input.liveUrl,
          github_url: input.githubUrl,
          tech_stack: input.techStack,
          icon_key: input.icon,
          snapshot_url: snapshotUrl,
          snapshot_storage_path: storagePath,
          snapshot_source: snapshotUrl
            ? (input.snapshotSource ?? existing?.snapshotSource ?? "upload")
            : null,
        })
        .eq("id", id)
        .select(
          "id, system_name, issued_month, details, visit_url, github_url, tech_stack, icon_key, snapshot_url, snapshot_storage_path, snapshot_source"
        )
        .single();

      if (error || !data) {
        if (newlyUploadedPath) await deletePortfolioAsset(newlyUploadedPath);
        throw new Error(error?.message ?? "Failed to update project.");
      }

      if (previousStoragePath && previousStoragePath !== storagePath) {
        void deletePortfolioAsset(previousStoragePath);
      }

      const fullDetails = String(data.details);
      const updated: ProjectItem = {
        id: String(data.id),
        title: String(data.system_name),
        issuedMonth: String(data.issued_month),
        date: formatLongMonthBulletYear(String(data.issued_month)),
        description: summarizeDescription(fullDetails),
        details: fullDetails,
        icon: (data.icon_key as IconKey) || "code2",
        url: "#",
        techStack: Array.isArray(data.tech_stack) ? data.tech_stack.map(String) : [],
        liveUrl: data.visit_url ? String(data.visit_url) : "https://example.com",
        githubUrl: data.github_url ? String(data.github_url) : "https://github.com",
        image: data.snapshot_url ? String(data.snapshot_url) : undefined,
        snapshotStoragePath: data.snapshot_storage_path
          ? String(data.snapshot_storage_path)
          : null,
        snapshotSource:
          data.snapshot_source === "auto_capture" || data.snapshot_source === "upload"
            ? data.snapshot_source
            : null,
      };

      store.setSlice(
        "projects",
        (prev) => prev.map((proj) => (proj.id === id ? updated : proj)),
        { source: "supabase" }
      );
      revalidateServerTag(PORTFOLIO_CACHE_TAGS.projects);
      return updated;
    },
    [store, revalidateServerTag]
  );

  const deleteProject = useCallback(
    async (id: string) => {
      const client = await loadSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      const target = store.getSlice("projects").find((proj) => proj.id === id);
      const { error } = await client.from("projects").delete().eq("id", id);
      if (error) throw new Error(error.message);

      if (target?.snapshotStoragePath) {
        const { deletePortfolioAsset } = await loadSupabaseStorage();
        void deletePortfolioAsset(target.snapshotStoragePath);
      }

      store.setSlice(
        "projects",
        (prev) => prev.filter((proj) => proj.id !== id),
        { source: "supabase" }
      );
      revalidateServerTag(PORTFOLIO_CACHE_TAGS.projects);
    },
    [store, revalidateServerTag]
  );

  const updateContact = useCallback(
    async (next: ContactInfo) => {
      const client = await loadSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      const { error } = await client.from("contact_settings").upsert(
        {
          id: 1,
          contact_email: next.email,
          mobile_number: next.phone,
          linkedin_url: next.socials.linkedin,
          github_url: next.socials.github,
          facebook_url: next.socials.facebook,
        },
        { onConflict: "id" }
      );

      if (error) throw new Error(error.message);

      store.setSlice("contact", next, { source: "supabase" });
      revalidateServerTag(PORTFOLIO_CACHE_TAGS.contact);
    },
    [store, revalidateServerTag]
  );

  const updateBusinessCard = useCallback(
    async (input: UpdateBusinessCardInput): Promise<BusinessCardInfo> => {
      const client = await loadSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      const { dataUrlToFile, deletePortfolioAsset, uploadPortfolioAsset } =
        await loadSupabaseStorage();

      const existing = store.getSlice("businessCard");
      const previousStoragePath = existing.avatarStoragePath ?? null;

      let avatarUrl: string | null = null;
      let storagePath: string | null = null;
      let newlyUploadedPath: string | null = null;

      if (input.avatarImage) {
        if (input.avatarImage.startsWith("data:")) {
          const file = dataUrlToFile(input.avatarImage, "business-card-avatar");
          const uploaded = await uploadPortfolioAsset(file, "business-card");
          avatarUrl = uploaded.publicUrl;
          storagePath = uploaded.storagePath;
          newlyUploadedPath = uploaded.storagePath;
        } else if (input.avatarImage.startsWith("blob:")) {
          throw new Error("Profile picture must finish compressing before saving.");
        } else {
          avatarUrl = input.avatarImage;
          storagePath =
            existing.avatarUrl === input.avatarImage ? previousStoragePath : null;
        }
      }

      const trimmedQr = input.qrUrl.trim();
      const { data, error } = await client
        .from("business_card")
        .upsert(
          {
            id: 1,
            avatar_url: avatarUrl,
            avatar_storage_path: storagePath,
            job_title: input.jobTitle.trim() || INITIAL_BUSINESS_CARD.jobTitle,
            company_name: input.companyName.trim(),
            qr_url: trimmedQr || null,
          },
          { onConflict: "id" }
        )
        .select("avatar_url, avatar_storage_path, job_title, company_name, qr_url")
        .single();

      if (error || !data) {
        if (newlyUploadedPath) await deletePortfolioAsset(newlyUploadedPath);
        throw new Error(error?.message ?? "Failed to update business card.");
      }

      if (previousStoragePath && previousStoragePath !== storagePath) {
        void deletePortfolioAsset(previousStoragePath);
      }

      const updated: BusinessCardInfo = {
        avatarUrl: data.avatar_url ? String(data.avatar_url) : null,
        avatarStoragePath: data.avatar_storage_path
          ? String(data.avatar_storage_path)
          : null,
        jobTitle: String(data.job_title ?? INITIAL_BUSINESS_CARD.jobTitle),
        companyName: String(data.company_name ?? ""),
        qrUrl: data.qr_url ? String(data.qr_url) : null,
      };

      store.setSlice("businessCard", updated, { source: "supabase" });
      revalidateServerTag(PORTFOLIO_CACHE_TAGS.businessCard);
      return updated;
    },
    [store, revalidateServerTag]
  );

  const actions = useMemo<PortfolioActions>(
    () => ({
      isSupabaseReady: isSupabaseConfigured,
      refreshPortfolio,
      replaceCvFile,
      addTechStackItems,
      removeTechStackItem,
      addEducation,
      updateEducation,
      deleteEducation,
      addExperience,
      deleteExperience,
      addCertification,
      updateCertification,
      deleteCertification,
      addProject,
      updateProject,
      deleteProject,
      updateContact,
      updateBusinessCard,
    }),
    [
      refreshPortfolio,
      replaceCvFile,
      addTechStackItems,
      removeTechStackItem,
      addEducation,
      updateEducation,
      deleteEducation,
      addExperience,
      deleteExperience,
      addCertification,
      updateCertification,
      deleteCertification,
      addProject,
      updateProject,
      deleteProject,
      updateContact,
      updateBusinessCard,
    ]
  );

  // Context value stays referentially constant — mutations never force unrelated sections to re-render
  const contextValue = useMemo<PortfolioStoreContextValue>(
    () => ({ store, actions }),
    [store, actions]
  );

  return (
    <PortfolioStoreContext.Provider value={contextValue}>
      {children}
    </PortfolioStoreContext.Provider>
  );
}

function usePortfolioStoreContext(): PortfolioStoreContextValue {
  const ctx = useContext(PortfolioStoreContext);
  if (!ctx) {
    throw new Error("Portfolio hooks must be used within a PortfolioProvider");
  }
  return ctx;
}

function usePortfolioSlice<K extends keyof PortfolioState>(key: K): PortfolioState[K] {
  const { store } = usePortfolioStoreContext();
  return useSyncExternalStore(
    useCallback((listener) => store.subscribe(key, listener), [store, key]),
    useCallback(() => store.getSlice(key), [store, key]),
    useCallback(() => store.getSlice(key), [store, key])
  );
}

export function useProfileName(): string {
  return usePortfolioSlice("profileName");
}

export function useCvFile(): CvFileInfo {
  return usePortfolioSlice("cvFile");
}

export function useCoreStack(): string[] {
  return usePortfolioSlice("coreStack");
}

export function useEducation(): EducationItem[] {
  return usePortfolioSlice("education");
}

export function useExperiences(): ExperienceItem[] {
  return usePortfolioSlice("experiences");
}

export function useCertifications(): CertificationItem[] {
  return usePortfolioSlice("certifications");
}

export function useProjects(): ProjectItem[] {
  return usePortfolioSlice("projects");
}

export function useContact(): ContactInfo {
  return usePortfolioSlice("contact");
}

export function useBusinessCard(): BusinessCardInfo {
  return usePortfolioSlice("businessCard");
}

export function usePortfolioLoading(): LoadingSlices {
  const { store } = usePortfolioStoreContext();
  return useSyncExternalStore(
    useCallback((listener) => store.subscribe("loading", listener), [store]),
    useCallback(() => store.getLoading(), [store]),
    useCallback(() => store.getLoading(), [store])
  );
}

export function usePortfolioActions(): PortfolioActions {
  return usePortfolioStoreContext().actions;
}
