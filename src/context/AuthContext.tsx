"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { AuthChangeEvent, Session, SupabaseClient } from "@supabase/supabase-js";
import { hasStoredSupabaseSession, isSupabaseConfigured } from "@/lib/supabaseConfig";

export type Role = "viewer" | "admin";

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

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
}

const ADMIN_CACHE_KEY = "idc-portfolio-admin-uid";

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

function readCachedAdminUid(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ADMIN_CACHE_KEY);
  } catch {
    return null;
  }
}

function writeCachedAdminUid(userId: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (userId) {
      window.localStorage.setItem(ADMIN_CACHE_KEY, userId);
    } else {
      window.localStorage.removeItem(ADMIN_CACHE_KEY);
    }
  } catch {
    // Ignore storage restrictions
  }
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
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const explicitSignOutRef = useRef(false);
  const authSubscribedRef = useRef(false);
  const cleanupAuthListenersRef = useRef<(() => void) | null>(null);

  const openAuthModal = useCallback(() => setIsAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setIsAuthModalOpen(false), []);

  const syncSession = useCallback(
    async (client: SupabaseClient, session: Session | null, event?: AuthChangeEvent) => {
      // Only clear authenticated user state on explicit sign-out or when no session exists on init
      if (!session?.user) {
        if (event === "SIGNED_OUT" || explicitSignOutRef.current || !event || event === "INITIAL_SESSION") {
          setUser(null);
          setAccessToken(null);
          if (event === "SIGNED_OUT" || explicitSignOutRef.current) {
            writeCachedAdminUid(null);
          }
        }
        setIsLoading(false);
        return;
      }

      const sessionUser = session.user;
      const email = sessionUser.email ?? "";
      setAccessToken(session.access_token);

      // Optimistically preserve admin role during token refresh / page reload if cached for this user
      const cachedUid = readCachedAdminUid();
      if (cachedUid === sessionUser.id) {
        setUser((prev) =>
          prev?.id === sessionUser.id && prev.role === "admin"
            ? prev
            : { id: sessionUser.id, email, role: "admin" }
        );
      }

      const check = await checkAdminAllowlist(client, sessionUser.id);

      if (check.status === "admin") {
        writeCachedAdminUid(sessionUser.id);
        setUser({ id: sessionUser.id, email, role: "admin" });
      } else if (check.status === "not_admin") {
        // Never auto-sign out the Supabase session; simply keep non-admin as viewer
        if (cachedUid === sessionUser.id) {
          writeCachedAdminUid(null);
        }
        setUser({ id: sessionUser.id, email, role: "viewer" });
      } else {
        // Transient network/RLS error: preserve existing or cached admin state, never sign out
        setUser((prev) => {
          if (prev?.id === sessionUser.id) return prev;
          return {
            id: sessionUser.id,
            email,
            role: cachedUid === sessionUser.id ? "admin" : "viewer",
          };
        });
      }

      setIsLoading(false);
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

      const handleVisibilityChange = () => {
        if (document.visibilityState === "visible") {
          client.auth.startAutoRefresh();
        }
      };
      document.addEventListener("visibilitychange", handleVisibilityChange);

      cleanupAuthListenersRef.current = () => {
        authSubscribedRef.current = false;
        subscription.unsubscribe();
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      };
    },
    [syncSession]
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !hasStoredSupabaseSession()) {
      return;
    }

    let active = true;

    void loadSupabaseClient().then((client) => {
      if (!active || !client) return;
      ensureAuthListeners(client);

      void client.auth.getSession().then(({ data }) => {
        if (!active) return;
        void syncSession(client, data.session, "INITIAL_SESSION");
      });
    });

    return () => {
      active = false;
      cleanupAuthListenersRef.current?.();
      cleanupAuthListenersRef.current = null;
    };
  }, [ensureAuthListeners, syncSession]);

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
        setUser({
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

      writeCachedAdminUid(signedInUser.id);
      setUser({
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
    writeCachedAdminUid(null);
    const client = await loadSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    setUser(null);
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
