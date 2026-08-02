import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ShieldAlert, Mail, Lock, ArrowRight, Radar } from "lucide-react";
import { AuthScene, AuthField } from "@/components/auth/AuthScene";

export const Route = createFileRoute("/admin-login")({
  head: () => ({
    meta: [
      { title: "Admin access · Recon Fusion" },
      { name: "description", content: "Administrator sign-in for Recon Fusion." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLoginPage,
});

function AdminLoginPage() {
  const navigate = useNavigate();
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
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const { data: roleOk, error: rErr } = await supabase.rpc("has_role", {
        _user_id: data.user!.id,
        _role: "admin",
      });
      if (rErr) throw rErr;
      if (!roleOk) {
        await supabase.auth.signOut();
        throw new Error("This account is not an administrator.");
      }
      toast.success("Welcome back, admin");
      navigate({ to: "/" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthScene accent="var(--color-rf-critical)">
      <div className="flex items-center gap-3 mb-5">
        <div
          className="size-11 rounded-xl grid place-items-center relative"
          style={{
            background: "linear-gradient(135deg, var(--color-rf-critical), color-mix(in oklab, var(--color-rf-critical) 40%, black))",
            boxShadow: "0 8px 24px -8px var(--color-rf-critical), inset 0 1px 0 rgba(255,255,255,0.25)",
          }}
        >
          <ShieldAlert className="size-5 text-white" strokeWidth={2.5} />
          <span
            aria-hidden
            className="absolute inset-0 rounded-xl"
            style={{
              boxShadow: "0 0 0 1px color-mix(in oklab, var(--color-rf-critical) 45%, transparent)",
              animation: "rf-pulse-dot 2s ease-out infinite",
            }}
          />
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-[0.22em] text-[var(--color-rf-critical)] font-display">
            Restricted zone
          </div>
          <div className="text-[18px] font-semibold text-[var(--color-rf-fg)] leading-tight">
            Administrator access
          </div>
        </div>
      </div>

      <div
        className="mb-5 rounded-lg border px-3 py-2.5 text-[11px] text-[var(--color-rf-fg-dim)] flex items-start gap-2"
        style={{
          background: "color-mix(in oklab, var(--color-rf-critical) 8%, transparent)",
          borderColor: "color-mix(in oklab, var(--color-rf-critical) 30%, transparent)",
        }}
      >
        <span
          className="size-1.5 rounded-full mt-1.5"
          style={{ background: "var(--color-rf-critical)", boxShadow: "0 0 8px var(--color-rf-critical)" }}
        />
        <span>
          Elevated privileges required. Non-admin accounts will be signed out immediately.
        </span>
      </div>

      <form onSubmit={onSubmit} className="space-y-2.5">
        <AuthField icon={<Mail className="size-4" />} placeholder="admin@company.com" type="email" value={email} onChange={setEmail} autoComplete="email" />
        <AuthField icon={<Lock className="size-4" />} placeholder="Admin password" type="password" value={password} onChange={setPassword} autoComplete="current-password" />
        <button
          type="submit"
          disabled={busy}
          className="group w-full h-11 rounded-lg text-[13.5px] font-semibold text-white flex items-center justify-center gap-1.5 disabled:opacity-70 transition-all duration-200 hover:gap-2.5 relative overflow-hidden"
          style={{
            background: "linear-gradient(135deg, var(--color-rf-critical), color-mix(in oklab, var(--color-rf-critical) 60%, black))",
            boxShadow: "0 10px 30px -10px var(--color-rf-critical)",
          }}
        >
          <span
            aria-hidden
            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            style={{
              background: "linear-gradient(120deg, transparent 30%, rgba(255,255,255,0.35) 50%, transparent 70%)",
              animation: "authShine 1.6s ease-out infinite",
            }}
          />
          <span className="relative flex items-center gap-1.5 group-hover:gap-2.5 transition-all">
            {busy ? "Verifying…" : "Sign in as admin"}
            <ArrowRight className="size-4" />
          </span>
        </button>
      </form>

      <div className="mt-6 pt-4 border-t flex items-center justify-between text-[11px]" style={{ borderColor: "var(--color-rf-line)" }}>
        <Link to="/" className="text-[var(--color-rf-muted)] hover:text-[var(--color-rf-fg-dim)] transition-colors">
          ← Dashboard
        </Link>
        <Link
          to="/login"
          className="flex items-center gap-1 text-[var(--color-rf-muted)] hover:text-[var(--color-rf-accent)] transition-colors"
        >
          <Radar className="size-3" /> User sign-in
        </Link>
      </div>

      <style>{`@keyframes authShine { 0%{transform:translateX(-100%);} 100%{transform:translateX(100%);} }`}</style>
    </AuthScene>
  );
}