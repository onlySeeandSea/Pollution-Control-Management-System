"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, FlaskConical, Lock } from "lucide-react";
import { PsuLogo } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { useFeedback } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth/auth-provider";
import { DEMO_ACCOUNTS, ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const { user, loading, mode, signInDemo, signInWithPassword, signUp } = useAuth();
  const { toast } = useFeedback();
  const router = useRouter();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && user) router.replace("/");
  }, [loading, user, router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid email address.");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (tab === "signup" && !fullName.trim()) return setError("Enter your full name.");
    setBusy(true);
    try {
      if (tab === "signin") await signInWithPassword(email.trim(), password);
      else toast.success("Sign-up submitted", await signUp(email.trim(), password, fullName.trim()));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-canvas">
      <div className="absolute inset-x-0 top-0 h-80 bg-brand-700" aria-hidden />
      <div className="relative mx-auto max-w-[520px] px-4 py-12">
        <div className="mb-6 text-center text-white">
          <PsuLogo size={84} className="mx-auto mb-4 ring-4" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-400">Republic of the Philippines</p>
          <h1 className="mt-1 text-[22px] font-bold leading-tight">Pollution Control Management System</h1>
          <p className="mt-1.5 text-[13px] text-[#c7d6ec]">Pangasinan State University · Waste Management and Pollution Control Office</p>
        </div>

        <div className="rounded-card border border-line border-t-4 border-t-gold-400 bg-white p-7 shadow-card">
          {mode === "demo" ? (
            <>
              <h2 className="text-xl font-bold text-brand-700">Sign in</h2>
              <div className="mt-3 flex items-start gap-2 rounded-md border border-l-4 border-gold-400 bg-gold-50 px-3.5 py-3 text-[13px] leading-relaxed text-ink">
                <FlaskConical className="mt-0.5 size-4 shrink-0 text-warn" />
                <p>
                  <span className="font-bold text-brand-700">Demonstration Mode.</span> Supabase is not configured, so records are kept in this browser. Choose a sample account to
                  explore each role&apos;s permissions.
                </p>
              </div>
              <ul className="mt-5 space-y-2.5">
                {DEMO_ACCOUNTS.map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => {
                        signInDemo(a.id);
                        router.replace("/");
                      }}
                      className="group flex w-full items-center gap-3 rounded-lg border border-line bg-white p-3 text-left transition hover:border-brand-700 hover:bg-brand-50 cursor-pointer"
                      data-testid={`demo-${a.role}`}
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-white bg-gold-400 text-xs font-extrabold tracking-wide text-brand-700 ring-1 ring-gold-500/40">
                        {ROLE_LABELS[a.role]
                          .split(" ")
                          .map((w) => w[0])
                          .join("")
                          .slice(0, 3)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-ink">{ROLE_LABELS[a.role]}</span>
                        <span className="block text-xs text-muted">{ROLE_DESCRIPTIONS[a.role]}</span>
                      </span>
                      <ArrowRight className="size-4 text-brand-300 transition group-hover:translate-x-0.5 group-hover:text-brand-700" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <h2 className="text-xl font-bold text-brand-700">{tab === "signin" ? "Sign in" : "Create an account"}</h2>
              <p className="mt-1 text-sm text-muted">Use your PSU account. New accounts start with Viewer access until an administrator assigns a role.</p>
              <div className="mt-5 inline-flex rounded-lg bg-mute-bg p-1 text-sm">
                {(["signin", "signup"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={cn("rounded-md px-3 py-1.5 font-medium cursor-pointer", tab === t ? "bg-white text-brand-700 shadow-sm" : "text-muted")}
                  >
                    {t === "signin" ? "Sign in" : "Sign up"}
                  </button>
                ))}
              </div>
              <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
                {tab === "signup" ? (
                  <Field label="Full name" htmlFor="fullName" required>
                    <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
                  </Field>
                ) : null}
                <Field label="Email" htmlFor="email" required>
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                </Field>
                <Field label="Password" htmlFor="password" required>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={tab === "signin" ? "current-password" : "new-password"}
                  />
                </Field>
                {error ? (
                  <p className="rounded-lg border border-[#f4c2c2] bg-bad-bg p-2.5 text-sm font-medium text-bad" role="alert">
                    {error}
                  </p>
                ) : null}
                <Button type="submit" className="w-full" size="lg" loading={busy}>
                  <Lock /> {tab === "signin" ? "Sign in" : "Create account"}
                </Button>
              </form>
            </>
          )}
        </div>

        <ul className="mt-6 grid grid-cols-2 gap-2 text-[13px] text-muted">
          {["PCO duties & compliance", "AOP 2028 monitoring", "Digital WACS form", "Reports · PDF · Excel"].map((t) => (
            <li key={t} className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2">
              <span className="size-1.5 rounded-full bg-gold-400" aria-hidden />
              {t}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-center text-xs text-muted">
          One place for Pollution Control Officer records, the 2028 Annual Operational Plan, the standardized WACS, supporting documents and reports. Prototype for
          institutional presentation.
        </p>
      </div>
    </div>
  );
}
