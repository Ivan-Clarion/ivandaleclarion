export type Role = "viewer" | "admin";

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

interface CachedAuthEnvelope {
  version: 1;
  cachedAt: number;
  user: AuthUser;
}

export const AUTH_CACHE_KEY = "idc-portfolio-auth-cache-v1";
export const ADMIN_UID_CACHE_KEY = "idc-portfolio-admin-uid";

const listeners = new Set<() => void>();
let snapshotInitialized = false;
let cachedSnapshot: AuthUser | null = null;
let storageListenerAttached = false;

function isValidAuthUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<AuthUser>;
  return (
    typeof candidate.id === "string" &&
    candidate.id.length > 0 &&
    typeof candidate.email === "string" &&
    (candidate.role === "admin" || candidate.role === "viewer")
  );
}

function sameAuthUser(a: AuthUser | null, b: AuthUser | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.id === b.id && a.email === b.email && a.role === b.role;
}

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function readCachedAuthUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedAuthEnvelope>;
    if (parsed && parsed.version === 1 && isValidAuthUser(parsed.user)) {
      return parsed.user;
    }
    return null;
  } catch {
    return null;
  }
}

export function readCachedAdminUid(): string | null {
  const cachedUser = readCachedAuthUser();
  if (cachedUser?.role === "admin") {
    return cachedUser.id;
  }
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ADMIN_UID_CACHE_KEY);
  } catch {
    return null;
  }
}

export function writeCachedAuthUser(user: AuthUser | null): void {
  if (!sameAuthUser(cachedSnapshot, user)) {
    cachedSnapshot = user;
    snapshotInitialized = true;
  }

  if (typeof window !== "undefined") {
    try {
      if (user) {
        const envelope: CachedAuthEnvelope = {
          version: 1,
          cachedAt: Date.now(),
          user,
        };
        window.localStorage.setItem(AUTH_CACHE_KEY, JSON.stringify(envelope));
        if (user.role === "admin") {
          window.localStorage.setItem(ADMIN_UID_CACHE_KEY, user.id);
        } else {
          window.localStorage.removeItem(ADMIN_UID_CACHE_KEY);
        }
      } else {
        window.localStorage.removeItem(AUTH_CACHE_KEY);
        window.localStorage.removeItem(ADMIN_UID_CACHE_KEY);
      }
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  notifyListeners();
}

export function getAuthCacheSnapshot(): AuthUser | null {
  if (typeof window === "undefined") return null;
  if (!snapshotInitialized) {
    cachedSnapshot = readCachedAuthUser();
    snapshotInitialized = true;
  }
  return cachedSnapshot;
}

export function getServerAuthCacheSnapshot(): AuthUser | null {
  return null;
}

function handleCrossTabStorage(event: StorageEvent): void {
  if (
    event.key !== null &&
    event.key !== AUTH_CACHE_KEY &&
    event.key !== ADMIN_UID_CACHE_KEY
  ) {
    return;
  }
  const next = readCachedAuthUser();
  if (!sameAuthUser(cachedSnapshot, next)) {
    cachedSnapshot = next;
    snapshotInitialized = true;
    notifyListeners();
  }
}

export function subscribeAuthCache(listener: () => void): () => void {
  listeners.add(listener);

  if (typeof window !== "undefined" && !storageListenerAttached) {
    window.addEventListener("storage", handleCrossTabStorage);
    storageListenerAttached = true;
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined" && storageListenerAttached) {
      window.removeEventListener("storage", handleCrossTabStorage);
      storageListenerAttached = false;
    }
  };
}

/**
 * Returns true if the JWT access token is expired or within `bufferSeconds` of expiring.
 */
export function isSessionExpiringSoon(
  expiresAtSeconds?: number | null,
  bufferSeconds = 600
): boolean {
  if (typeof expiresAtSeconds !== "number" || !Number.isFinite(expiresAtSeconds)) {
    return true;
  }
  const nowSeconds = Math.floor(Date.now() / 1000);
  return expiresAtSeconds - nowSeconds <= bufferSeconds;
}
