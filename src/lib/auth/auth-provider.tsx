"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Role } from "@/lib/types";
import { supabaseConfigured } from "@/lib/data/repository";
import { can as canRole, DEMO_ACCOUNTS, type Permission } from "./roles";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  campus: string;
  designation: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  mode: "demo" | "supabase";
  can: (p: Permission) => boolean;
  signInDemo: (accountId: string) => void;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<string>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const DEMO_SESSION_KEY = "pcms:v1:session";

async function loadSupabaseUser(): Promise<AuthUser | null> {
  const { getSupabase } = await import("@/lib/data/supabase-client");
  const sb = getSupabase();
  const { data } = await sb.auth.getSession();
  const u = data.session?.user;
  if (!u) return null;
  const { data: prof } = await sb.from("profiles").select("*").eq("id", u.id).maybeSingle();
  const p = (prof ?? {}) as Record<string, string>;
  return {
    id: u.id,
    email: u.email ?? "",
    fullName: p.full_name || (u.user_metadata?.full_name as string) || u.email || "User",
    role: ((p.role as Role) || "viewer") as Role,
    campus: p.campus || "",
    designation: p.designation || "",
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const mode = supabaseConfigured() ? "supabase" : "demo";
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    if (mode === "demo") {
      try {
        const id = window.localStorage.getItem(DEMO_SESSION_KEY);
        const acct = DEMO_ACCOUNTS.find((a) => a.id === id);
        if (acct) setUser({ ...acct });
      } catch {
        /* storage unavailable */
      }
      setLoading(false);
    } else {
      loadSupabaseUser()
        .then((u) => active && setUser(u))
        .catch(() => active && setUser(null))
        .finally(() => active && setLoading(false));
      import("@/lib/data/supabase-client").then(({ getSupabase }) => {
        const { data } = getSupabase().auth.onAuthStateChange(() => {
          loadSupabaseUser().then((u) => active && setUser(u)).catch(() => undefined);
        });
        unsubscribe = () => data.subscription.unsubscribe();
      });
    }
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [mode]);

  const signInDemo = useCallback((accountId: string) => {
    const acct = DEMO_ACCOUNTS.find((a) => a.id === accountId);
    if (!acct) return;
    try {
      window.localStorage.setItem(DEMO_SESSION_KEY, acct.id);
    } catch {
      /* ignore */
    }
    setUser({ ...acct });
  }, []);

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const { getSupabase } = await import("@/lib/data/supabase-client");
    const { error } = await getSupabase().auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    setUser(await loadSupabaseUser());
  }, []);

  const signUp = useCallback(async (email: string, password: string, fullName: string) => {
    const { getSupabase } = await import("@/lib/data/supabase-client");
    const { data, error } = await getSupabase().auth.signUp({ email, password, options: { data: { full_name: fullName } } });
    if (error) throw new Error(error.message);
    if (data.session) {
      setUser(await loadSupabaseUser());
      return "Account created. You are signed in with Viewer access until an administrator assigns a role.";
    }
    return "Account created. Check your email to confirm it, then sign in. New accounts start with Viewer access.";
  }, []);

  const signOut = useCallback(async () => {
    if (mode === "demo") {
      try {
        window.localStorage.removeItem(DEMO_SESSION_KEY);
      } catch {
        /* ignore */
      }
    } else {
      const { getSupabase } = await import("@/lib/data/supabase-client");
      await getSupabase().auth.signOut();
    }
    setUser(null);
  }, [mode]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      mode,
      can: (p: Permission) => canRole(user?.role, p),
      signInDemo,
      signInWithPassword,
      signUp,
      signOut,
    }),
    [user, loading, mode, signInDemo, signInWithPassword, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
