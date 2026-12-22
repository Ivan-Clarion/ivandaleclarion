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
import type { AuthChangeEvent, Session, SupabaseClient } from "@supabase/supabase-js";
import {
  AUTH_CACHE_KEY,
  getAuthCacheSnapshot,
  getServerAuthCacheSnapshot,
  isSessionExpiringSoon,
  readCachedAdminUid,
  subscribeAuthCache,
  writeCachedAuthUser,
  type AuthUser,
  type Role,
} from "@/lib/authCache";
import { hasStoredSupabaseSession, isSupabaseConfigured } from "@/lib/supabaseConfig";

export type { AuthUser, Role };

interface LoginResult {
  ok: boolean;
  error?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  role: Role;
  isAdmin: boolean;
  isConfigured: boolean;
  isLoading: boolean;
  accessToken: string | null;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<boolean>;
  getFreshAccessToken: () => Promise<string | null>;
}

// Proactively rotate access tokens well before expiry so sessions stay alive seamlessly
const TOKEN_REFRESH_BUFFER_SECONDS = 10 * 60; // 10 minutes before JWT expiry
const KEEP_ALIVE_INTERVAL_MS = 10 * 60 * 1000; // Check every 10 minutes while tab is open

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

type AdminCheckResult =
  | { status: "admin" }
  | { status: "not_admin" }
  | { status: "error" };

async function loadSupabaseClient(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured) return null;
  const { getSupabaseClient } = await import("@/lib/supabase");
  return getSupabaseClient();
}

async function checkAdminAllowlist(
  client: SupabaseClient,
  userId: string
): Promise<AdminCheckResult> {
  try {
    const { data, error } = await client
      .from("admin_users")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      return { status: "error" };
    }
    return data?.user_id ? { status: "admin" } : { status: "not_admin" };
  } catch {
    return { status: "error" };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // Instant client-side cached auth hydration (null on SSR for zero hydration mismatch)
  const user = useSyncExternalStore(
    subscribeAuthCache,
    getAuthCacheSnapshot,
    getServerAuthCacheSnapshot
  );
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const explicitSignOutRef = useRef(false);
  const authSubscribedRef = useRef(false);
  const cleanupAuthListenersRef = useRef<(() => void) | null>(null);
  const refreshInFlightRef = useRef<Promise<Session | null> | null>(null);

  const openAuthModal = useCallback(() => setIsAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setIsAuthModalOpen(false), []);

  const syncSession = useCallback(
    async (client: SupabaseClient, session: Session | null, event?: AuthChangeEvent) => {
      if (!session?.user) {
        // Clear cached auth ONLY on explicit sign-out or confirmed SIGNED_OUT / empty INITIAL_SESSION
        if (event === "SIGNED_OUT" || explicitSignOutRef.current) {
          writeCachedAuthUser(null);
          setAccessToken(null);
        } else if (event === "INITIAL_SESSION" || !event) {
          // If offline, preserve cached auth user so UI does not log out during temporary disconnects
          const isOnline = typeof navigator === "undefined" || navigator.onLine;
          if (isOnline) {
            writeCachedAuthUser(null);
          }
          setAccessToken(null);
        }
        setIsLoading(false);
        return;
      }

      const sessionUser = session.user;
      const email = sessionUser.email ?? "";
      setAccessToken(session.access_token);

      // Optimistically preserve cached admin state during token rotation / reload
      const cachedUid = readCachedAdminUid();
      if (cachedUid === sessionUser.id) {
        writeCachedAuthUser({ id: sessionUser.id, email, role: "admin" });
      }

      // Avoid redundant allowlist queries on routine background TOKEN_REFRESHED events for already-verified admin
      const currentCached = getAuthCacheSnapshot();
      if (
        event === "TOKEN_REFRESHED" &&
        currentCached?.id === sessionUser.id &&
        currentCached.role === "admin"
      ) {
        setIsLoading(false);
        return;
      }

      const check = await checkAdminAllowlist(client, sessionUser.id);

      if (check.status === "admin") {
        writeCachedAuthUser({ id: sessionUser.id, email, role: "admin" });
      } else if (check.status === "not_admin") {
        // Never auto-sign out the Supabase session; keep non-admin as viewer
        writeCachedAuthUser({ id: sessionUser.id, email, role: "viewer" });
      } else {
        // Transient network/RLS error: preserve existing or cached admin state, never sign out
        const preservedRole: Role =
          currentCached?.id === sessionUser.id
            ? currentCached.role
            : cachedUid === sessionUser.id
              ? "admin"
              : "viewer";
        writeCachedAuthUser({ id: sessionUser.id, email, role: preservedRole });
      }

      setIsLoading(false);
    },
    []
  );

  /**
   * Deduplicated proactive token refresh: checks whether the current JWT is expired
   * or within 10 minutes of expiring and silently rotates it via Supabase's refresh token.
   */
  const refreshSessionIfNeeded = useCallback(
    async (client: SupabaseClient, force = false): Promise<Session | null> => {
      if (explicitSignOutRef.current) return null;

      if (refreshInFlightRef.current) {
        return refreshInFlightRef.current;
      }

      const task = (async (): Promise<Session | null> => {
        try {
          const { data: currentData } = await client.auth.getSession();
          const currentSession = currentData.session;

          if (!currentSession) {
            return null;
          }

          if (
            !force &&
            !isSessionExpiringSoon(currentSession.expires_at, TOKEN_REFRESH_BUFFER_SECONDS)
          ) {
            setAccessToken(currentSession.access_token);
            return currentSession;
          }

          const { data: refreshedData, error: refreshError } =
            await client.auth.refreshSession();

          if (!refreshError && refreshedData.session) {
            setAccessToken(refreshedData.session.access_token);
            return refreshedData.session;
          }

          // If offline or transient error, keep the current session object intact
          setAccessToken(currentSession.access_token);
          return currentSession;
        } catch {
          return null;
        }
      })();

      refreshInFlightRef.current = task;
      try {
        return await task;
      } finally {
        if (refreshInFlightRef.current === task) {
          refreshInFlightRef.current = null;
        }
      }
    },
    []
  );

  const ensureAuthListeners = useCallback(
    (client: SupabaseClient) => {
      if (authSubscribedRef.current) return;
      authSubscribedRef.current = true;
      client.auth.startAutoRefresh();

      const {
        data: { subscription },
      } = client.auth.onAuthStateChange((event, session) => {
        void syncSession(client, session, event);
      });

      const handleResumeRefresh = () => {
        if (document.visibilityState === "hidden") return;
        client.auth.startAutoRefresh();
        void refreshSessionIfNeeded(client, false);
      };

      const handleOnline = () => {
        client.auth.startAutoRefresh();
        void refreshSessionIfNeeded(client, false);
      };

      const handleCrossTabTokenSync = (event: StorageEvent) => {
        if (!event.key) return;
        if (
          event.key === AUTH_CACHE_KEY ||
          (event.key.startsWith("sb-") && event.key.endsWith("-auth-token"))
        ) {
          void client.auth.getSession().then(({ data }) => {
            if (data.session) {
              setAccessToken(data.session.access_token);
            } else if (!event.newValue) {
              setAccessToken(null);
            }
          });
        }
      };

      const keepAliveTimer = window.setInterval(() => {
        if (document.visibilityState === "visible") {
          void refreshSessionIfNeeded(client, false);
        }
      }, KEEP_ALIVE_INTERVAL_MS);

      document.addEventListener("visibilitychange", handleResumeRefresh);
      window.addEventListener("focus", handleResumeRefresh);
      window.addEventListener("online", handleOnline);
      window.addEventListener("storage", handleCrossTabTokenSync);

      cleanupAuthListenersRef.current = () => {
        authSubscribedRef.current = false;
        subscription.unsubscribe();
        window.clearInterval(keepAliveTimer);
        document.removeEventListener("visibilitychange", handleResumeRefresh);
        window.removeEventListener("focus", handleResumeRefresh);
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("storage", handleCrossTabTokenSync);
      };
    },
    [refreshSessionIfNeeded, syncSession]
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !hasStoredSupabaseSession()) {
      return;
    }

    let active = true;

    void loadSupabaseClient().then(async (client) => {
      if (!active || !client) return;
      ensureAuthListeners(client);

      // Immediately refresh if the stored JWT expired while the browser was closed
      const activeSession = await refreshSessionIfNeeded(client, false);
      if (!active) return;
      await syncSession(client, activeSession, "INITIAL_SESSION");
    });

    return () => {
      active = false;
      cleanupAuthListenersRef.current?.();
      cleanupAuthListenersRef.current = null;
    };
  }, [ensureAuthListeners, refreshSessionIfNeeded, syncSession]);

  const refreshSession = useCallback(async (): Promise<boolean> => {
    const client = await loadSupabaseClient();
    if (!client) return false;
    ensureAuthListeners(client);
    const session = await refreshSessionIfNeeded(client, true);
    if (!session) return false;
    await syncSession(client, session, "TOKEN_REFRESHED");
    return true;
  }, [ensureAuthListeners, refreshSessionIfNeeded, syncSession]);

  const getFreshAccessToken = useCallback(async (): Promise<string | null> => {
    if (!isSupabaseConfigured) return null;
    const client = await loadSupabaseClient();
    if (!client) return accessToken;
    ensureAuthListeners(client);
    const session = await refreshSessionIfNeeded(client, false);
    return session?.access_token ?? accessToken;
  }, [accessToken, ensureAuthListeners, refreshSessionIfNeeded]);

  const login = useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      const client = await loadSupabaseClient();
      if (!client) {
        return {
          ok: false,
          error:
            "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local and restart the dev server.",
        };
      }

      const trimmedEmail = email.trim();
      if (!trimmedEmail || !password) {
        return { ok: false, error: "Please enter both email and password." };
      }

      explicitSignOutRef.current = false;
      ensureAuthListeners(client);

      const { data, error } = await client.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error || !data.session?.user) {
        return { ok: false, error: error?.message ?? "Invalid email or password." };
      }

      const signedInUser = data.session.user;
      setAccessToken(data.session.access_token);

      const check = await checkAdminAllowlist(client, signedInUser.id);
      if (check.status === "not_admin") {
        // Do NOT auto-sign out — keep session intact as viewer and inform user clearly
        writeCachedAuthUser({
          id: signedInUser.id,
          email: signedInUser.email ?? trimmedEmail,
          role: "viewer",
        });
        return {
          ok: false,
          error:
            "Signed in, but this account is not allowlisted in public.admin_users yet. Link it in Supabase SQL Editor and refresh.",
        };
      }

      if (check.status === "error") {
        return {
          ok: false,
          error:
            "Signed in, but could not verify public.admin_users (check that supabase/schema.sql has been run).",
        };
      }

      writeCachedAuthUser({
        id: signedInUser.id,
        email: signedInUser.email ?? trimmedEmail,
        role: "admin",
      });
      setIsAuthModalOpen(false);
      return { ok: true };
    },
    [ensureAuthListeners]
  );

  const logout = useCallback(async () => {
    explicitSignOutRef.current = true;
    writeCachedAuthUser(null);
    const client = await loadSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    setAccessToken(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role: user?.role ?? "viewer",
      isAdmin: user?.role === "admin",
      isConfigured: isSupabaseConfigured,
      isLoading,
      accessToken,
      isAuthModalOpen,
      openAuthModal,
      closeAuthModal,
      login,
      logout,
      refreshSession,
      getFreshAccessToken,
    }),
    [
      user,
      isLoading,
      accessToken,
      isAuthModalOpen,
      openAuthModal,
      closeAuthModal,
      login,
      logout,
      refreshSession,
      getFreshAccessToken,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
