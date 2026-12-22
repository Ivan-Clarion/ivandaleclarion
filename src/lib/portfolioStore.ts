import {
  DEFAULT_PORTFOLIO_STATE,
  type InitialPortfolioPayload,
  type PortfolioState,
} from "@/lib/portfolioTypes";

export type PortfolioSliceKey = keyof PortfolioState | "loading";

export interface LoadingSlices {
  cvFile: boolean;
  coreStack: boolean;
  education: boolean;
  experiences: boolean;
  certifications: boolean;
  projects: boolean;
  contact: boolean;
  businessCard: boolean;
}

export const CLIENT_CACHE_KEY = "idc-portfolio-client-cache-v1";
export const CLIENT_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

interface CachedClientEnvelope {
  version: 1;
  cachedAt: number;
  source: "supabase" | "seed";
  state: PortfolioState;
}

const IDLE_LOADING: LoadingSlices = {
  cvFile: false,
  coreStack: false,
  education: false,
  experiences: false,
  certifications: false,
  projects: false,
  contact: false,
  businessCard: false,
};

const ALL_LOADING: LoadingSlices = {
  cvFile: true,
  coreStack: true,
  education: true,
  experiences: true,
  certifications: true,
  projects: true,
  contact: true,
  businessCard: true,
};

function fingerprint(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return "";
  }
}

/**
 * Preserves exact object references for unchanged items by ID so React.memo cards
 * do NOT re-render when a new row is added or background revalidation runs.
 */
function mergeItemsById<T extends { id: string }>(prev: T[], next: T[]): T[] {
  if (prev.length === 0) return next;

  const prevMap = new Map<string, { item: T; hash: string }>();
  for (const item of prev) {
    prevMap.set(item.id, { item, hash: fingerprint(item) });
  }

  let changed = prev.length !== next.length;
  const merged = next.map((item, idx) => {
    const existing = prevMap.get(item.id);
    if (existing && existing.hash === fingerprint(item)) {
      if (prev[idx] !== existing.item) {
        changed = true;
      }
      return existing.item;
    }
    changed = true;
    return item;
  });

  return changed ? merged : prev;
}

function mergeStringArray(prev: string[], next: string[]): string[] {
  if (prev.length === next.length && prev.every((val, idx) => val === next[idx])) {
    return prev;
  }
  return next;
}

export function readClientCache(): CachedClientEnvelope | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CLIENT_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedClientEnvelope>;
    if (
      parsed &&
      parsed.version === 1 &&
      typeof parsed.cachedAt === "number" &&
      parsed.state
    ) {
      return parsed as CachedClientEnvelope;
    }
    return null;
  } catch {
    return null;
  }
}

export function writeClientCache(
  state: PortfolioState,
  source: "supabase" | "seed"
): void {
  if (typeof window === "undefined") return;
  try {
    const payload: CachedClientEnvelope = {
      version: 1,
      cachedAt: Date.now(),
      source,
      state,
    };
    window.localStorage.setItem(CLIENT_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export interface PortfolioStore {
  getState: () => PortfolioState;
  getSlice: <K extends keyof PortfolioState>(key: K) => PortfolioState[K];
  getLoading: () => LoadingSlices;
  subscribe: (key: PortfolioSliceKey, listener: () => void) => () => void;
  setSlice: <K extends keyof PortfolioState>(
    key: K,
    updater: PortfolioState[K] | ((prev: PortfolioState[K]) => PortfolioState[K]),
    options?: { persist?: boolean; source?: "supabase" | "seed" }
  ) => boolean;
  mergeSnapshot: (
    nextState: Partial<PortfolioState>,
    options?: { persist?: boolean; source?: "supabase" | "seed" }
  ) => (keyof PortfolioState)[];
  setLoading: (next: Partial<LoadingSlices> | boolean) => void;
}

export function createPortfolioStore(
  initialData?: InitialPortfolioPayload,
  startLoading = false
): PortfolioStore {
  let state: PortfolioState = initialData?.state
    ? {
        ...DEFAULT_PORTFOLIO_STATE,
        ...initialData.state,
        profileName: initialData.state.profileName || DEFAULT_PORTFOLIO_STATE.profileName,
        education: Array.isArray(initialData.state.education)
          ? initialData.state.education
          : DEFAULT_PORTFOLIO_STATE.education,
        businessCard: initialData.state.businessCard
          ? {
              ...DEFAULT_PORTFOLIO_STATE.businessCard,
              ...initialData.state.businessCard,
            }
          : DEFAULT_PORTFOLIO_STATE.businessCard,
      }
    : DEFAULT_PORTFOLIO_STATE;
  let dataSource: "supabase" | "seed" = initialData?.source ?? "seed";
  let loading: LoadingSlices = startLoading ? { ...ALL_LOADING } : { ...IDLE_LOADING };

  const hashes: Record<keyof PortfolioState, string> = {
    profileName: fingerprint(state.profileName),
    cvFile: fingerprint(state.cvFile),
    coreStack: fingerprint(state.coreStack),
    education: fingerprint(state.education),
    experiences: fingerprint(state.experiences),
    certifications: fingerprint(state.certifications),
    projects: fingerprint(state.projects),
    contact: fingerprint(state.contact),
    businessCard: fingerprint(state.businessCard),
  };

  const listeners: Record<PortfolioSliceKey, Set<() => void>> = {
    profileName: new Set(),
    cvFile: new Set(),
    coreStack: new Set(),
    education: new Set(),
    experiences: new Set(),
    certifications: new Set(),
    projects: new Set(),
    contact: new Set(),
    businessCard: new Set(),
    loading: new Set(),
  };

  const notify = (key: PortfolioSliceKey) => {
    for (const listener of listeners[key]) {
      listener();
    }
  };

  const setSlice = <K extends keyof PortfolioState>(
    key: K,
    updater: PortfolioState[K] | ((prev: PortfolioState[K]) => PortfolioState[K]),
    options?: { persist?: boolean; source?: "supabase" | "seed" }
  ): boolean => {
    const prevSlice = state[key];
    const candidate =
      typeof updater === "function"
        ? (updater as (prev: PortfolioState[K]) => PortfolioState[K])(prevSlice)
        : updater;

    let resolved = candidate;
    if (key === "coreStack") {
      resolved = mergeStringArray(
        prevSlice as string[],
        candidate as string[]
      ) as PortfolioState[K];
    } else if (
      key === "education" ||
      key === "experiences" ||
      key === "certifications" ||
      key === "projects"
    ) {
      resolved = mergeItemsById(
        prevSlice as Array<{ id: string }>,
        candidate as Array<{ id: string }>
      ) as PortfolioState[K];
    }

    const nextHash = fingerprint(resolved);
    if (nextHash === hashes[key]) {
      return false;
    }

    hashes[key] = nextHash;
    state = { ...state, [key]: resolved };
    if (options?.source) {
      dataSource = options.source;
    }

    if (options?.persist !== false) {
      writeClientCache(state, dataSource);
    }

    notify(key);
    return true;
  };

  const mergeSnapshot = (
    nextState: Partial<PortfolioState>,
    options?: { persist?: boolean; source?: "supabase" | "seed" }
  ): (keyof PortfolioState)[] => {
    const changedKeys: (keyof PortfolioState)[] = [];
    const keys: (keyof PortfolioState)[] = [
      "profileName",
      "cvFile",
      "coreStack",
      "education",
      "experiences",
      "certifications",
      "projects",
      "contact",
      "businessCard",
    ];

    for (const key of keys) {
      const value = nextState[key];
      if (value === undefined) continue;
      const didChange = setSlice(key, value as PortfolioState[typeof key], {
        persist: false,
        source: options?.source,
      });
      if (didChange) {
        changedKeys.push(key);
      }
    }

    if (options?.source) {
      dataSource = options.source;
    }

    if (options?.persist !== false) {
      writeClientCache(state, dataSource);
    }

    return changedKeys;
  };

  const setLoading = (next: Partial<LoadingSlices> | boolean) => {
    const target: LoadingSlices =
      typeof next === "boolean"
        ? next
          ? { ...ALL_LOADING }
          : { ...IDLE_LOADING }
        : { ...loading, ...next };

    const isSame =
      loading.cvFile === target.cvFile &&
      loading.coreStack === target.coreStack &&
      loading.education === target.education &&
      loading.experiences === target.experiences &&
      loading.certifications === target.certifications &&
      loading.projects === target.projects &&
      loading.contact === target.contact &&
      loading.businessCard === target.businessCard;

    if (isSame) return;

    loading = target;
    notify("loading");
  };

  return {
    getState: () => state,
    getSlice: (key) => state[key],
    getLoading: () => loading,
    subscribe: (key, listener) => {
      listeners[key].add(listener);
      return () => {
        listeners[key].delete(listener);
      };
    },
    setSlice,
    mergeSnapshot,
    setLoading,
  };
}
