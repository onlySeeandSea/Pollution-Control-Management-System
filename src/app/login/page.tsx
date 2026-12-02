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
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-brand-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-gold-400/10" aria-hidden />
        <div className="absolute -bottom-32 -left-16 size-[28rem] rounded-full bg-white/5" aria-hidden />
        <div className="relative flex items-center gap-4">
          <PsuLogo size={72} className="rounded-2xl p-1.5" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">Republic of the Philippines</p>
            <p className="text-xl font-semibold">Pangasinan State University</p>
            <p className="text-sm text-brand-100/80">Waste Management and Pollution Control Office</p>
          </div>
        </div>
        <div className="relative max-w-lg">
          <h1 className="text-4xl font-semibold leading-tight">Pollution Control Management System</h1>
          <p className="mt-4 text-brand-100/85">
            One place for Pollution Control Officer records, monitoring of the 2028 Annual Operational Plan, the standardized Waste Analysis and
            Characterization Study, supporting documents and institutional reports.
          </p>
          <ul className="mt-8 grid grid-cols-2 gap-3 text-sm">
            {["PCO duties & compliance", "AOP 2028 monitoring", "Digital WACS form", "Reports · PDF · Excel"].map((t) => (
              <li key={t} className="flex items-center gap-2 rounded-lg bg-white/8 px-3 py-2 ring-1 ring-white/10">
                <span className="size-1.5 rounded-full bg-gold-400" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-brand-200/70">Prototype for institutional presentation.</p>
      </section>

      <section className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <PsuLogo size={56} />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Pangasinan State University</p>
              <p className="font-semibold text-ink">Pollution Control Management System</p>
            </div>
          </div>

          {mode === "demo" ? (
            <>
              <h2 className="text-2xl font-semibold text-ink">Sign in</h2>
              <div className="mt-3 flex items-start gap-2 rounded-lg bg-gold-50 p-3 text-sm text-gold-700 ring-1 ring-gold-200">
                <FlaskConical className="mt-0.5 size-4 shrink-0" />
                <p>
                  <span className="font-semibold">Demonstration Mode.</span> Supabase is not configured, so records are kept in this browser. Choose a sample account to
                  explore each role&apos;s permissions.
                </p>
              </div>
              <ul className="mt-6 space-y-2.5">
                {DEMO_ACCOUNTS.map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => {
                        signInDemo(a.id);
                        router.replace("/");
                      }}
                      className="group flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-card transition hover:border-brand-300 hover:shadow-md cursor-pointer"
                      data-testid={`demo-${a.role}`}
                    >
                      <span className="flex size-10 items-center justify-center rounded-lg bg-brand-50 text-sm font-semibold text-brand-700">
                        {ROLE_LABELS[a.role]
                          .split(" ")
                          .map((w) => w[0])
                          .join("")
                          .slice(0, 3)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-ink">{ROLE_LABELS[a.role]}</span>
                        <span className="block text-xs text-slate-500">{ROLE_DESCRIPTIONS[a.role]}</span>
                      </span>
                      <ArrowRight className="size-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-700" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-semibold text-ink">{tab === "signin" ? "Sign in" : "Create an account"}</h2>
              <p className="mt-1 text-sm text-slate-500">Use your PSU account. New accounts start with Viewer access until an administrator assigns a role.</p>
              <div className="mt-5 inline-flex rounded-lg bg-slate-100 p-1 text-sm">
                {(["signin", "signup"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={cn("rounded-md px-3 py-1.5 font-medium cursor-pointer", tab === t ? "bg-white text-ink shadow-sm" : "text-slate-500")}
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
                  <p className="rounded-lg bg-red-50 p-2.5 text-sm text-red-700" role="alert">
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
      </section>
    </div>
  );
}
