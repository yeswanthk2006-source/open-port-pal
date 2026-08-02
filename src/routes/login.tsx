import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { toast } from "sonner";
import { Radar, Mail, Lock, ArrowRight, Chrome, ShieldAlert } from "lucide-react";
import { AuthScene, AuthField } from "@/components/auth/AuthScene";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in · Recon Fusion" },
      { name: "description", content: "Sign in to your Recon Fusion analyst workspace." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/" });
    });
  }, [navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Signed in");
        navigate({ to: "/" });
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        toast.success("Account created — check your inbox to confirm");
        setMode("signin");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle() {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error(result.error.message ?? "Google sign in failed");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/" });
  }

  return (
    <AuthScene>
      <div className="flex items-center gap-3 mb-5">
        <div
          className="size-11 rounded-xl grid place-items-center relative"
          style={{
            background: "linear-gradient(135deg, var(--color-rf-accent), color-mix(in oklab, var(--color-rf-accent) 40%, black))",
            boxShadow: "0 8px 24px -8px var(--color-rf-accent), inset 0 1px 0 rgba(255,255,255,0.25)",
          }}
        >
          <Radar className="size-5 text-[var(--color-rf-bg)]" strokeWidth={2.5} />
          <span
            aria-hidden
            className="absolute inset-0 rounded-xl"
            style={{
              boxShadow: "0 0 0 1px color-mix(in oklab, var(--color-rf-accent) 40%, transparent)",
              animation: "rf-pulse-dot 2.4s ease-out infinite",
            }}
          />
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-[0.22em] text-[var(--color-rf-accent)] font-display">
            Recon Fusion
          </div>
          <div className="text-[18px] font-semibold text-[var(--color-rf-fg)] leading-tight">
            Analyst sign-in
          </div>
        </div>
      </div>

      <p className="text-[12px] text-[var(--color-rf-muted)] mb-5">
        Access your recon workspace and continue investigating.
      </p>

      <div
        className="flex gap-1 p-1 rounded-lg mb-4 relative"
        style={{ background: "color-mix(in oklab, var(--color-rf-bg) 80%, transparent)" }}
      >
        <div
          className="absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-md transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{
            background: "var(--color-rf-panel)",
            boxShadow: "0 4px 14px -6px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06)",
            transform: mode === "signin" ? "translateX(0)" : "translateX(100%)",
          }}
        />
        {(["signin", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={
              "relative flex-1 h-8 rounded-md text-[12px] font-medium transition-colors " +
              (mode === m ? "text-[var(--color-rf-fg)]" : "text-[var(--color-rf-muted)] hover:text-[var(--color-rf-fg-dim)]")
            }
          >
            {m === "signin" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="space-y-2.5">
        <AuthField icon={<Mail className="size-4" />} placeholder="you@company.com" type="email" value={email} onChange={setEmail} autoComplete="email" />
        <AuthField icon={<Lock className="size-4" />} placeholder="Password" type="password" value={password} onChange={setPassword} autoComplete={mode === "signin" ? "current-password" : "new-password"} />
        <button
          type="submit"
          disabled={busy}
          className="group w-full h-11 rounded-lg text-[13.5px] font-semibold text-[var(--color-rf-bg)] flex items-center justify-center gap-1.5 disabled:opacity-70 transition-all duration-200 hover:gap-2.5 relative overflow-hidden"
          style={{
            background: "linear-gradient(135deg, var(--color-rf-accent), color-mix(in oklab, var(--color-rf-accent) 65%, white))",
            boxShadow: "0 10px 30px -10px var(--color-rf-accent)",
          }}
        >
          <span
            aria-hidden
            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            style={{
              background: "linear-gradient(120deg, transparent 30%, rgba(255,255,255,0.4) 50%, transparent 70%)",
              transform: "translateX(-100%)",
              animation: "authShine 1.6s ease-out infinite",
            }}
          />
          <span className="relative flex items-center gap-1.5 group-hover:gap-2.5 transition-all">
            {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
            <ArrowRight className="size-4" />
          </span>
        </button>
      </form>

      <div className="my-5 flex items-center gap-2 text-[10px] uppercase tracking-widest text-[var(--color-rf-muted)]">
        <div className="flex-1 h-px bg-[var(--color-rf-line)]" />
        or continue with
        <div className="flex-1 h-px bg-[var(--color-rf-line)]" />
      </div>

      <button
        type="button"
        onClick={onGoogle}
        className="w-full h-11 rounded-lg border text-[13px] font-medium flex items-center justify-center gap-2 text-[var(--color-rf-fg)] hover:bg-white/[0.04] hover:border-[var(--color-rf-accent)]/50 transition-all"
        style={{
          borderColor: "var(--color-rf-line-strong)",
          background: "color-mix(in oklab, var(--color-rf-bg) 50%, transparent)",
        }}
      >
        <Chrome className="size-4" /> Continue with Google
      </button>

      <div className="mt-6 pt-4 border-t flex items-center justify-between text-[11px]" style={{ borderColor: "var(--color-rf-line)" }}>
        <Link to="/" className="text-[var(--color-rf-muted)] hover:text-[var(--color-rf-fg-dim)] transition-colors">
          ← Dashboard
        </Link>
        <Link
          to="/admin-login"
          className="flex items-center gap-1 text-[var(--color-rf-muted)] hover:text-[var(--color-rf-critical)] transition-colors"
        >
          <ShieldAlert className="size-3" /> Admin sign-in
        </Link>
      </div>

      <style>{`@keyframes authShine { 0%{transform:translateX(-100%);} 100%{transform:translateX(100%);} }`}</style>
    </AuthScene>
  );
}