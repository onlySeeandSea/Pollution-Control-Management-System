"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Spinner } from "@/components/ui/misc";
import { useAuth } from "@/lib/auth/auth-provider";
import { DataProvider, useData } from "@/lib/data/data-provider";

function DataGate({ children }: { children: ReactNode }) {
  const { ready, error } = useData();
  if (!ready) return <Spinner label="Loading records…" />;
  if (error)
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
        <p className="flex items-center gap-2 font-semibold">
          <AlertTriangle className="size-4" /> Could not load data
        </p>
        <p className="mt-1">{error}</p>
        <p className="mt-2 text-red-700">If you are using Supabase, check that the migrations in supabase/migrations have been run and that your account has a profile.</p>
      </div>
    );
  return <>{children}</>;
}

export default function AppLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label={loading ? "Checking session…" : "Redirecting to sign in…"} />
      </div>
    );
  }

  return (
    <DataProvider>
      <AppShell>
        <DataGate>{children}</DataGate>
      </AppShell>
    </DataProvider>
  );
}
