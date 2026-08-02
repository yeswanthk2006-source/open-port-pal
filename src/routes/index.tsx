import { createFileRoute } from "@tanstack/react-router";
import React, { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { useSession } from "@/hooks/use-session";
import { runRecon, type ReconResult } from "@/lib/recon.functions";
import {
  Activity,
  AlertTriangle,
  ChevronRight,
  Database,
  FileText,
  Filter,
  Globe,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  Network,
  Radar,
  Search,
  Server,
  Settings,
  Shield,
  ShieldAlert,
  Terminal,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  component: Dashboard,
});

type Sev = "critical" | "high" | "medium" | "low" | "info";

const sevMeta: Record<Sev, { label: string; color: string; bg: string; ring: string }> = {
  critical: { label: "CRITICAL", color: "text-[var(--color-rf-critical)]", bg: "bg-[var(--color-rf-critical)]/10", ring: "ring-[var(--color-rf-critical)]/30" },
  high:     { label: "HIGH",     color: "text-[var(--color-rf-high)]",     bg: "bg-[var(--color-rf-high)]/10",     ring: "ring-[var(--color-rf-high)]/30" },
  medium:   { label: "MEDIUM",   color: "text-[var(--color-rf-medium)]",   bg: "bg-[var(--color-rf-medium)]/10",   ring: "ring-[var(--color-rf-medium)]/30" },
  low:      { label: "LOW",      color: "text-[var(--color-rf-low)]",      bg: "bg-[var(--color-rf-low)]/10",      ring: "ring-[var(--color-rf-low)]/30" },
  info:     { label: "INFO",     color: "text-[var(--color-rf-info)]",     bg: "bg-[var(--color-rf-info)]/10",     ring: "ring-[var(--color-rf-info)]/30" },
};

const nav: Array<{ icon: typeof LayoutDashboard; label: string; badge?: string; badgeTone?: "critical" }> = [
  { icon: LayoutDashboard, label: "Overview" },
  { icon: Radar, label: "Discovery" },
  { icon: Server, label: "Assets" },
  { icon: ShieldAlert, label: "Findings" },
  { icon: Network, label: "Attack Surface" },
  { icon: Globe, label: "OSINT" },
  { icon: Database, label: "Sources" },
  { icon: FileText, label: "Reports" },
  { icon: Users, label: "Team" },
  { icon: Settings, label: "Settings" },
];

const kpiMeta: Array<{ label: string; icon: typeof Server }> = [
  { label: "Assets discovered", icon: Server },
  { label: "Open findings", icon: ShieldAlert },
  { label: "Exposure score", icon: Activity },
  { label: "Sources online", icon: Zap },
];

// Shared recon state so any subview can read the latest scan.
const ReconContext = React.createContext<ReconResult | null>(null);
const useRecon = () => React.useContext(ReconContext);
const emptyAssets: ReconResult["assets"] = [];
const emptyFindings: ReconResult["findings"] = [];
const emptySources: ReconResult["sources"] = [];



function Dashboard() {
  const [now, setNow] = useState(new Date());
  const { email, isAdmin, session, signOut } = useSession();
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const [activeNav, setActiveNav] = useState("Overview");
  const [activeChip, setActiveChip] = useState<"All" | "Critical" | "High" | "Assigned to me">("All");
  const [showFilters, setShowFilters] = useState(false);
  const [target, setTarget] = useState("");
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ReconResult | null>(null);
  const runReconFn = useServerFn(runRecon);

  const findings = result?.findings ?? emptyFindings;
  const assets = result?.assets ?? emptyAssets;
  const sources = result?.sources ?? emptySources;
  const sevDist = result?.sevDist ?? [];
  const sevTotal = Math.max(1, sevDist.reduce((a, b) => a + b.count, 0));
  const trend = result?.trend ?? [];
  const coverage = result?.coverage ?? [
    { label: "DNS & PDNS", pct: 0 },
    { label: "Cert Transparency", pct: 0 },
    { label: "Port scanning", pct: 0 },
    { label: "OSINT leaks", pct: 0 },
    { label: "Vuln intel", pct: 0 },
  ];

  const kpis = [
    { ...kpiMeta[0], value: result ? String(result.kpis.assets) : "—" },
    { ...kpiMeta[1], value: result ? String(result.kpis.findings) : "—" },
    { ...kpiMeta[2], value: result ? String(result.kpis.exposure) : "—" },
    { ...kpiMeta[3], value: result ? `${result.kpis.sourcesOnline}/${result.sources.length}` : "—" },
  ];

  const filteredFindings = useMemo(() => {
    if (activeChip === "Critical") return findings.filter((f) => f.sev === "critical");
    if (activeChip === "High") return findings.filter((f) => f.sev === "high");
    if (activeChip === "Assigned to me") return findings.slice(0, 3);
    return findings;
  }, [activeChip, findings]);

  const runScan = async () => {
    if (scanning) return;
    const t = target.trim();
    if (!t) {
      toast.error("Enter a target (domain or IP)");
      return;
    }
    setScanning(true);
    toast.success(`Scan initiated → ${t}`, { description: "Dispatching intelligence sources…" });
    try {
      const res = await runReconFn({ data: { target: t } });
      setResult(res);
      toast(`Scan complete → ${t}`, {
        description: `${res.kpis.assets} assets · ${res.kpis.findings} findings · exposure ${res.kpis.exposure}`,
      });
    } catch (e) {
      toast.error("Scan failed", { description: e instanceof Error ? e.message : String(e) });
    } finally {
      setScanning(false);
    }
  };

  return (
    <ReconContext.Provider value={result}>
    <div
      className="flex h-screen w-full overflow-hidden font-sans text-[13px]"
      style={{ background: "var(--color-rf-bg)", color: "var(--color-rf-fg)" }}
    >

      {/* Sidebar */}
      <aside
        className="w-60 shrink-0 border-r flex flex-col"
        style={{ background: "var(--color-rf-surface)", borderColor: "var(--color-rf-line)" }}
      >
        <div className="h-14 px-5 flex items-center gap-2.5 border-b" style={{ borderColor: "var(--color-rf-line)" }}>
          <div
            className="size-7 rounded-md grid place-items-center"
            style={{ background: "linear-gradient(135deg, var(--color-rf-accent), var(--color-rf-accent-dim))" }}
          >
            <Shield className="size-4 text-[var(--color-rf-bg)]" strokeWidth={2.5} />
          </div>
          <div className="leading-tight">
            <div className="text-[13px] font-semibold tracking-tight text-[var(--color-rf-fg)]">ReconFusion</div>
            <div className="text-[10px] text-[var(--color-rf-muted)] font-display">v3.14 · workspace</div>
          </div>
        </div>

        <div className="px-3 pt-4 pb-2 text-[10px] uppercase tracking-widest text-[var(--color-rf-muted)] font-medium">
          Workspace
        </div>
        <nav className="flex-1 px-2 space-y-0.5">
          {nav.map((n) => (
            <button
              key={n.label}
              type="button"
              onClick={() => {
                setActiveNav(n.label);
              }}
              className={
                "group w-full text-left flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[12.5px] transition-colors " +
                (activeNav === n.label
                  ? "text-[var(--color-rf-fg)] bg-[var(--color-rf-elev)]"
                  : "text-[var(--color-rf-fg-dim)] hover:text-[var(--color-rf-fg)] hover:bg-white/[0.03]")
              }
            >
              <n.icon className={"size-4 " + (activeNav === n.label ? "text-[var(--color-rf-accent)]" : "text-[var(--color-rf-muted)] group-hover:text-[var(--color-rf-fg-dim)]")} />
              <span className="flex-1">{n.label}</span>
              {n.badge && (
                <span
                  className={
                    "text-[10px] font-display px-1.5 py-0.5 rounded " +
                    (n.badgeTone === "critical"
                      ? "bg-[var(--color-rf-critical)]/15 text-[var(--color-rf-critical)]"
                      : "bg-white/5 text-[var(--color-rf-fg-dim)]")
                  }
                >
                  {n.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t space-y-2" style={{ borderColor: "var(--color-rf-line)" }}>
          <div className="rounded-md border p-2.5" style={{ borderColor: "var(--color-rf-line)", background: "var(--color-rf-elev)" }}>
            <div className="flex items-center gap-2 text-[11px] text-[var(--color-rf-fg-dim)]">
              <span className="size-1.5 rounded-full bg-[var(--color-rf-muted)]" />
              Engine status
            </div>
            <div className="mt-1 text-[10px] text-[var(--color-rf-muted)] font-display">
              Not connected
            </div>
          </div>
          <div className="flex items-center gap-2 px-1">
            <div className="size-7 rounded-full bg-[var(--color-rf-elev)] grid place-items-center text-[11px] font-semibold text-[var(--color-rf-accent)]">
              —
            </div>
            <div className="leading-tight">
              <div className="text-[12px] text-[var(--color-rf-fg)]">—</div>
              <div className="text-[10px] text-[var(--color-rf-muted)]">—</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header
          className="h-14 shrink-0 border-b flex items-center gap-4 px-5"
          style={{ background: "var(--color-rf-surface)", borderColor: "var(--color-rf-line)" }}
        >
          <div className="flex items-center gap-1.5 text-[12px] text-[var(--color-rf-muted)]">
            <span>Workspaces</span>
            <ChevronRight className="size-3.5" />
            <span className="text-[var(--color-rf-fg)] font-medium">{activeNav}</span>
          </div>

          <div className="flex-1 max-w-xl mx-auto">
            <div
              className="flex items-center gap-2 h-9 px-3 rounded-md border focus-within:border-[var(--color-rf-accent)]/60 transition-colors"
              style={{ background: "var(--color-rf-bg)", borderColor: "var(--color-rf-line-strong)" }}
            >
              <Search className="size-4 text-[var(--color-rf-muted)]" />
              <input
                type="text"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") runScan(); }}
                spellCheck={false}
                className="flex-1 bg-transparent outline-none text-[13px] text-[var(--color-rf-fg)] placeholder:text-[var(--color-rf-muted)] font-display"
                aria-label="Target"
              />
              <kbd className="text-[10px] font-display text-[var(--color-rf-muted)] border rounded px-1 py-0.5" style={{ borderColor: "var(--color-rf-line-strong)" }}>
                ⌘K
              </kbd>
            </div>
          </div>

          <div className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={"h-9 px-3 rounded-md text-[12px] font-medium flex items-center gap-1.5 border transition-colors " + (showFilters ? "text-[var(--color-rf-fg)] bg-white/[0.04]" : "text-[var(--color-rf-fg-dim)] hover:text-[var(--color-rf-fg)] hover:bg-white/[0.03]")}
              style={{ borderColor: "var(--color-rf-line-strong)" }}
            >
              <Filter className="size-3.5" /> Filter
            </button>
            <button
              type="button"
              onClick={runScan}
              disabled={scanning}
              className="h-9 px-3.5 rounded-md text-[12px] font-semibold flex items-center gap-1.5 text-[var(--color-rf-bg)] disabled:opacity-70 hover:brightness-110 transition"
              style={{ background: "var(--color-rf-accent)" }}
            >
              <Radar className={"size-3.5 " + (scanning ? "animate-spin" : "")} /> {scanning ? "Scanning…" : "Run scan"}
            </button>
            <div className="h-6 w-px bg-[var(--color-rf-line-strong)] mx-1" />
            {session ? (
              <div className="flex items-center gap-2 animate-[rf-slide-up_400ms_var(--ease-out-expo)_both]">
                {isAdmin && (
                  <span
                    className="text-[10px] font-display font-semibold px-1.5 py-0.5 rounded uppercase tracking-wider"
                    style={{
                      color: "var(--color-rf-critical)",
                      background: "color-mix(in oklab, var(--color-rf-critical) 12%, transparent)",
                      border: "1px solid color-mix(in oklab, var(--color-rf-critical) 30%, transparent)",
                    }}
                    title="Administrator"
                  >
                    Admin
                  </span>
                )}
                <div
                  className="hidden md:flex items-center gap-2 h-9 px-2 rounded-md border"
                  style={{ borderColor: "var(--color-rf-line-strong)" }}
                  title={email ?? ""}
                >
                  <div className="size-5 rounded-full grid place-items-center text-[10px] font-semibold text-[var(--color-rf-bg)]"
                    style={{ background: "var(--color-rf-accent)" }}>
                    {email?.[0]?.toUpperCase() ?? "U"}
                  </div>
                  <span className="text-[12px] text-[var(--color-rf-fg-dim)] max-w-[140px] truncate">{email}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void signOut();
                    toast("Signed out");
                  }}
                  className="h-9 px-2.5 rounded-md text-[12px] font-medium flex items-center gap-1.5 text-[var(--color-rf-fg-dim)] hover:text-[var(--color-rf-fg)] hover:bg-white/[0.03] border transition-colors"
                  style={{ borderColor: "var(--color-rf-line-strong)" }}
                  title="Sign out"
                >
                  <LogOut className="size-3.5" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="h-9 px-3 rounded-md text-[12px] font-semibold flex items-center gap-1.5 border text-[var(--color-rf-fg)] hover:bg-white/[0.03] transition-colors animate-[rf-slide-up_400ms_var(--ease-out-expo)_both]"
                style={{ borderColor: "var(--color-rf-line-strong)" }}
              >
                <LogIn className="size-3.5" /> Sign in
              </Link>
            )}
            {showFilters && (
              <div
                className="absolute right-0 top-11 z-20 w-56 rounded-md border p-3 shadow-2xl"
                style={{ background: "var(--color-rf-surface)", borderColor: "var(--color-rf-line-strong)" }}
              >
                <div className="text-[10px] uppercase tracking-wider text-[var(--color-rf-muted)] mb-2">Quick filters</div>
                {["Critical only", "Last 24h", "Assigned to me", "External only"].map((f) => (
                  <label key={f} className="flex items-center gap-2 py-1 text-[12px] text-[var(--color-rf-fg-dim)] cursor-pointer hover:text-[var(--color-rf-fg)]">
                    <input type="checkbox" className="accent-[var(--color-rf-accent)]" /> {f}
                  </label>
                ))}
              </div>
            )}
          </div>
        </header>

        {/* Target strip */}
        <div
          className="px-5 py-3 border-b flex items-center gap-6"
          style={{ background: "var(--color-rf-surface)", borderColor: "var(--color-rf-line)" }}
        >
          <div className="flex items-center gap-2">
            <Globe className="size-4 text-[var(--color-rf-accent)]" />
            <span className="font-display text-[13px] text-[var(--color-rf-fg)]">{target || "No target set"}</span>
          </div>
          <div className="h-4 w-px bg-[var(--color-rf-line-strong)]" />
          <MetaKV k="IP" v={result?.ip ?? "—"} />
          <MetaKV k="ASN" v={result?.asn ?? "—"} />
          <MetaKV k="Country" v={result?.country ?? "—"} />
          <MetaKV k="Last scan" v={now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })} />
          <div className="ml-auto flex items-center gap-1.5 text-[11px] text-[var(--color-rf-muted)]">
            <span className="size-1.5 rounded-full bg-[var(--color-rf-muted)]" />
            Not monitoring
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {activeNav !== "Overview" && <ModuleView name={activeNav} />}
          {activeNav === "Overview" && (
          <>
          {/* KPIs */}
          <div className="px-5 pt-5 grid grid-cols-4 gap-3">
            {kpis.map((k, i) => (
              <Panel key={k.label} className="p-4" delay={i * 40}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[11px] text-[var(--color-rf-muted)] uppercase tracking-wider">{k.label}</div>
                    <div className="mt-1.5 text-2xl font-semibold tracking-tight text-[var(--color-rf-fg)] font-display">{k.value}</div>
                  </div>
                  <div className="size-8 rounded-md grid place-items-center border" style={{ borderColor: "var(--color-rf-line-strong)", background: "var(--color-rf-elev)" }}>
                    <k.icon className="size-4 text-[var(--color-rf-accent)]" />
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2 text-[11px]">
                  <span className="font-display font-semibold text-[var(--color-rf-low)]">
                    {result ? "live" : "—"}
                  </span>
                  <span className="text-[var(--color-rf-muted)]">
                    {result ? "from last scan" : "no scan yet"}
                  </span>
                </div>

              </Panel>
            ))}
          </div>

          {/* Row: Exposure trend | Severity distribution | Coverage */}
          <div className="px-5 pt-3 grid grid-cols-12 gap-3">
            <Panel className="col-span-6 p-4" delay={80}>
              <PanelHeader
                title={`Open ports · ${result?.target ?? "no target"}${result?.ip ? ` (${result.ip})` : ""}`}
                hint="TCP services reachable from the internet · Shodan InternetDB & Shodan host API"
              />
              {(() => {
                const seen = new Map<number, { port: number; name: string; sev: Sev }>();
                for (const a of result?.assets ?? []) {
                  const m = /^(\d+)\/tcp\s+(.*)$/.exec(a.ports);
                  if (!m) continue;
                  const port = Number(m[1]);
                  if (seen.has(port)) continue;
                  const crit = [23, 21, 3389, 445, 139, 5900, 1433, 3306, 5432, 27017, 6379, 9200];
                  const high = [22, 25, 110, 143, 8080, 8443];
                  const sev: Sev = crit.includes(port)
                    ? "critical"
                    : high.includes(port)
                    ? "high"
                    : port === 80 || port === 443
                    ? "low"
                    : "medium";
                  seen.set(port, { port, name: m[2], sev });
                }
                const ports = Array.from(seen.values()).sort((a, b) => a.port - b.port);
                if (ports.length === 0) {
                  return (
                    <div className="mt-4 h-32 grid place-items-center text-[12px] text-[var(--color-rf-muted)]">
                      {result
                        ? "No open TCP ports observed for this target."
                        : "Run a scan to enumerate open ports."}
                    </div>
                  );
                }
                return (
                  <div className="mt-3 flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                    {ports.map((p) => (
                      <div
                        key={p.port}
                        className={
                          "rounded-md border px-2.5 py-1.5 flex items-center gap-2 " +
                          sevMeta[p.sev].bg +
                          " " +
                          sevMeta[p.sev].ring
                        }
                      >
                        <span className="size-1.5 rounded-full" style={{ background: sevBar(p.sev) }} />
                        <span className="font-display text-[12px] text-[var(--color-rf-fg)]">
                          {p.port}/tcp
                        </span>
                        <span className="text-[11px] text-[var(--color-rf-fg-dim)]">{p.name}</span>
                        <span
                          className={
                            "text-[9.5px] uppercase font-display font-semibold ml-1 " +
                            sevMeta[p.sev].color
                          }
                        >
                          {sevMeta[p.sev].label}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </Panel>

            <Panel className="col-span-3 p-4" delay={120}>
              <PanelHeader title="Severity mix" hint="Last 24 hours" />
              <div className="mt-4 flex h-2 w-full overflow-hidden rounded-sm">
                {sevDist.map((s) => (
                  <div
                    key={s.sev}
                    className={sevMeta[s.sev].bg.replace("/10", "")}
                    style={{ width: `${(s.count / sevTotal) * 100}%`, background: sevBar(s.sev) }}
                  />
                ))}
              </div>
              <div className="mt-3 space-y-1.5">
                {sevDist.map((s) => (
                  <div key={s.sev} className="flex items-center gap-2 text-[11.5px]">
                    <span className="size-2 rounded-sm" style={{ background: sevBar(s.sev) }} />
                    <span className={sevMeta[s.sev].color + " font-display w-16"}>{sevMeta[s.sev].label}</span>
                    <span className="text-[var(--color-rf-muted)]">
                      {s.count} <span className="opacity-60">({((s.count / sevTotal) * 100).toFixed(0)}%)</span>
                    </span>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel className="col-span-3 p-4" delay={160}>
              <PanelHeader title="Coverage" hint="Signals ingested per module" />
              <div className="mt-4 space-y-2.5">
                {coverage.map((r) => (

                  <div key={r.label}>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[var(--color-rf-fg-dim)]">{r.label}</span>
                      <span className="text-[var(--color-rf-muted)] font-display">{r.pct}%</span>
                    </div>
                    <div className="mt-1 h-1 rounded-sm overflow-hidden" style={{ background: "var(--color-rf-line)" }}>
                      <div
                        className="h-full"
                        style={{
                          background: "var(--color-rf-accent)",
                          width: `${r.pct}%`,
                          animation: `rf-bar 900ms var(--ease-out-expo) both`,
                          ["--rf-w" as string]: `${r.pct}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          </div>

          {/* Row: Findings | Sources */}
          <div className="px-5 pt-3 grid grid-cols-12 gap-3">
            <Panel className="col-span-12 p-0 overflow-hidden" delay={180}>
              <GlobalThreatMap origins={result?.threatOrigins ?? []} hq={result?.hq ?? null} />
            </Panel>
            <Panel className="col-span-8" delay={200}>
              <div className="p-4 border-b flex items-center justify-between" style={{ borderColor: "var(--color-rf-line)" }}>
                <div>
                  <div className="text-[13px] font-semibold text-[var(--color-rf-fg)]">Prioritized findings</div>
                  <div className="text-[11px] text-[var(--color-rf-muted)]">Correlated across all sources · sorted by risk</div>
                </div>
                <div className="flex items-center gap-1.5 text-[11px]">
                  {(["All", "Critical", "High", "Assigned to me"] as const).map((c) => (
                    <Chip key={c} label={c} active={activeChip === c} onClick={() => setActiveChip(c)} />
                  ))}
                </div>
              </div>
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wider text-[var(--color-rf-muted)]">
                    <th className="text-left font-medium py-2 px-4">Severity</th>
                    <th className="text-left font-medium py-2 px-4">Finding</th>
                    <th className="text-left font-medium py-2 px-4">Asset</th>
                    <th className="text-left font-medium py-2 px-4">Source</th>
                    <th className="text-right font-medium py-2 px-4">Conf.</th>
                    <th className="text-right font-medium py-2 px-4 pr-5">Seen</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFindings.map((f) => (
                    <tr key={f.id} className="border-t hover:bg-white/[0.02] transition-colors" style={{ borderColor: "var(--color-rf-line)" }}>
                      <td className="py-2.5 px-4">
                        <span className={"inline-flex items-center gap-1.5 text-[10px] font-display font-semibold px-1.5 py-0.5 rounded ring-1 " + sevMeta[f.sev].bg + " " + sevMeta[f.sev].color + " " + sevMeta[f.sev].ring}>
                          <span className="size-1.5 rounded-full" style={{ background: "currentColor" }} />
                          {sevMeta[f.sev].label}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="text-[var(--color-rf-fg)]">{f.title}</div>
                        {f.cve && <div className="text-[10px] font-display text-[var(--color-rf-muted)] mt-0.5">{f.cve}</div>}
                      </td>
                      <td className="py-2.5 px-4 font-display text-[11.5px] text-[var(--color-rf-fg-dim)]">{f.asset}</td>
                      <td className="py-2.5 px-4 text-[11.5px] text-[var(--color-rf-fg-dim)]">{f.source}</td>
                      <td className="py-2.5 px-4 text-right font-display text-[var(--color-rf-fg-dim)]">{f.conf}%</td>
                      <td className="py-2.5 px-4 pr-5 text-right font-display text-[var(--color-rf-muted)]">{f.time}</td>
                    </tr>
                  ))}
                  {filteredFindings.length === 0 && (
                    <tr><td colSpan={6} className="py-6 text-center text-[12px] text-[var(--color-rf-muted)]">No findings yet.</td></tr>
                  )}
                </tbody>
              </table>
            </Panel>

            <Panel className="col-span-4" delay={240}>
              <div className="p-4 border-b flex items-center justify-between" style={{ borderColor: "var(--color-rf-line)" }}>
                <div>
                  <div className="text-[13px] font-semibold text-[var(--color-rf-fg)]">Intelligence sources</div>
                  <div className="text-[11px] text-[var(--color-rf-muted)]">No sources connected</div>
                </div>
                <button type="button" onClick={() => toast("Sources · manage panel", { description: "Configure API keys and quotas." })} className="text-[11px] text-[var(--color-rf-accent)] hover:underline">Manage</button>
              </div>
              <div className="max-h-[420px] overflow-y-auto divide-y" style={{ borderColor: "var(--color-rf-line)" }}>
                {sources.map((s) => {
                  const dotColor =
                    s.status === "ok" ? "var(--color-rf-low)" :
                    s.status === "warn" ? "var(--color-rf-medium)" :
                    "var(--color-rf-muted)";
                  const barPct = Math.min(100, (s.latency / 2000) * 100);
                  return (
                    <div key={s.name} className="px-4 py-2.5 flex items-center gap-3" style={{ borderColor: "var(--color-rf-line)" }}>
                      <span className="size-1.5 rounded-full shrink-0" style={{ background: dotColor, boxShadow: s.status === "ok" ? `0 0 6px ${dotColor}` : undefined }} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[12px] text-[var(--color-rf-fg)] truncate">{s.name}</span>
                          <span className="text-[10px] font-display text-[var(--color-rf-muted)] shrink-0">{s.hits ? s.hits.toLocaleString() : "—"} hits</span>
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <div className="flex-1 h-0.5 rounded-sm" style={{ background: "var(--color-rf-line)" }}>
                            <div className="h-full" style={{ background: dotColor, width: `${barPct}%` }} />
                          </div>
                          <span className="text-[10px] font-display text-[var(--color-rf-muted)] w-14 text-right">
                            {s.latency ? `${s.latency}ms` : "idle"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {sources.length === 0 && (
                  <div className="px-4 py-6 text-center text-[12px] text-[var(--color-rf-muted)]">No sources connected.</div>
                )}
              </div>
            </Panel>
          </div>

          {/* Row: Assets | Attack surface panel */}
          <div className="px-5 py-3 grid grid-cols-12 gap-3 pb-6">
            <Panel className="col-span-12 p-4" delay={260}>
              <PanelHeader title="Exposure score · 24h" hint="Composite of open ports, cert age, CVE severity, and OSINT leaks" />
              <div className="mt-3 h-32 flex items-end gap-1">
                {trend.map((v, i) => (
                  <div key={i} className="flex-1 flex flex-col justify-end">
                    <div
                      className="w-full rounded-sm"
                      style={{
                        height: `${v}%`,
                        background:
                          "linear-gradient(180deg, var(--color-rf-accent) 0%, rgba(56,189,248,0.15) 100%)",
                        animation: `rf-slide-up 400ms var(--ease-out-expo) ${i * 20}ms both`,
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex justify-between text-[10px] font-display text-[var(--color-rf-muted)]">
                <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>now</span>
              </div>
            </Panel>

            <Panel className="col-span-8" delay={280}>
              <div className="p-4 border-b flex items-center justify-between" style={{ borderColor: "var(--color-rf-line)" }}>
                <div>
                  <div className="text-[13px] font-semibold text-[var(--color-rf-fg)]">Asset inventory</div>
                  <div className="text-[11px] text-[var(--color-rf-muted)]">Deduplicated across sources · scored by risk</div>
                </div>
                <button type="button" onClick={() => toast("Asset registry", { description: "Opening full inventory." })} className="text-[11px] text-[var(--color-rf-accent)] hover:underline">Open registry</button>
              </div>
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wider text-[var(--color-rf-muted)]">
                    <th className="text-left font-medium py-2 px-4">Host</th>
                    <th className="text-left font-medium py-2 px-4">IP</th>
                    <th className="text-left font-medium py-2 px-4">Type</th>
                    <th className="text-left font-medium py-2 px-4">Ports</th>
                    <th className="text-left font-medium py-2 px-4">Fingerprint</th>
                    <th className="text-right font-medium py-2 px-4 pr-5">Risk</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map((a) => (
                    <tr key={a.host} className="border-t hover:bg-white/[0.02] transition-colors" style={{ borderColor: "var(--color-rf-line)" }}>
                      <td className="py-2.5 px-4 font-display text-[11.5px] text-[var(--color-rf-fg)]">{a.host}</td>
                      <td className="py-2.5 px-4 font-display text-[11.5px] text-[var(--color-rf-fg-dim)]">{a.ip}</td>
                      <td className="py-2.5 px-4">
                        <span className="text-[10px] font-display px-1.5 py-0.5 rounded border text-[var(--color-rf-fg-dim)]" style={{ borderColor: "var(--color-rf-line-strong)" }}>
                          {a.type}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-display text-[11.5px] text-[var(--color-rf-fg-dim)]">{a.ports}</td>
                      <td className="py-2.5 px-4 text-[11.5px] text-[var(--color-rf-fg-dim)]">{a.tech}</td>
                      <td className="py-2.5 px-4 pr-5">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 h-1 rounded-sm" style={{ background: "var(--color-rf-line)" }}>
                            <div
                              className="h-full rounded-sm"
                              style={{ width: `${a.risk}%`, background: a.risk >= 85 ? "var(--color-rf-critical)" : a.risk >= 60 ? "var(--color-rf-high)" : "var(--color-rf-low)" }}
                            />
                          </div>
                          <span className="font-display text-[11.5px] w-6 text-right text-[var(--color-rf-fg)]">{a.risk}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {assets.length === 0 && (
                    <tr><td colSpan={6} className="py-6 text-center text-[12px] text-[var(--color-rf-muted)]">No assets discovered yet.</td></tr>
                  )}
                </tbody>
              </table>
            </Panel>

            <Panel className="col-span-4 p-4" delay={320}>
              <PanelHeader title="Attack surface breakdown" hint="Externally reachable assets" />
              <div className="mt-4 grid grid-cols-2 gap-2">
                {(() => {
                  const s = result?.attackSurface;
                  const rows = [
                    { icon: Globe, label: "Domains", val: s?.domains ?? 0 },
                    { icon: Server, label: "Subdomains", val: s?.subdomains ?? 0 },
                    { icon: Network, label: "IPs", val: s?.ips ?? 0 },
                    { icon: Lock, label: "Certificates", val: s?.certs ?? 0 },
                    { icon: Terminal, label: "Services", val: s?.services ?? 0 },
                    { icon: AlertTriangle, label: "CVEs", val: s?.cves ?? 0 },
                  ];
                  return rows.map((r) => (
                    <div key={r.label} className="rounded-md border p-3" style={{ borderColor: "var(--color-rf-line)", background: "var(--color-rf-bg)" }}>
                      <div className="flex items-center justify-between">
                        <r.icon className="size-3.5 text-[var(--color-rf-accent)]" />
                        <span className="font-display text-[13px] text-[var(--color-rf-fg)]">{r.val}</span>
                      </div>
                      <div className="mt-1 text-[11px] text-[var(--color-rf-muted)]">{r.label}</div>
                    </div>
                  ));
                })()}
              </div>

              <div className="mt-4 pt-3 border-t" style={{ borderColor: "var(--color-rf-line)" }}>
                <div className="text-[11px] uppercase tracking-wider text-[var(--color-rf-muted)]">MITRE ATT&amp;CK matches</div>
                {result?.mitre?.some((m) => m.c > 0) ? (
                  <div className="mt-2 space-y-1">
                    {result.mitre.filter((m) => m.c > 0).slice(0, 5).map((m) => (
                      <div key={m.t} className="flex items-center justify-between text-[11px]">
                        <span className="font-display text-[var(--color-rf-accent)]">{m.t}</span>
                        <span className="text-[var(--color-rf-fg-dim)] truncate flex-1 ml-2">{m.n}</span>
                        <span className="font-display text-[var(--color-rf-fg)]">{m.c}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-2 text-[11px] text-[var(--color-rf-muted)]">No techniques observed yet.</div>
                )}
              </div>
            </Panel>
          </div>
          </>
          )}
        </div>
      </main>
    </div>
    </ReconContext.Provider>
  );
}

function sevBar(s: Sev) {
  if (s === "critical") return "var(--color-rf-critical)";
  if (s === "high") return "var(--color-rf-high)";
  if (s === "medium") return "var(--color-rf-medium)";
  if (s === "low") return "var(--color-rf-low)";
  return "var(--color-rf-info)";
}

function MetaKV({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="text-[10px] uppercase tracking-wider text-[var(--color-rf-muted)]">{k}</span>
      <span className="text-[12px] text-[var(--color-rf-fg-dim)] font-display">{v}</span>
    </div>
  );
}

function Chip({ label, active, onClick }: { label: string; active?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "px-2 py-1 rounded text-[11px] border transition-colors " +
        (active
          ? "text-[var(--color-rf-fg)] bg-[var(--color-rf-elev)] border-[var(--color-rf-line-strong)]"
          : "text-[var(--color-rf-fg-dim)] border-transparent hover:bg-white/[0.03]")
      }
    >
      {label}
    </button>
  );
}

function PanelHeader({ title, hint }: { title: string; hint?: string }) {
  return (
    <div>
      <div className="text-[13px] font-semibold text-[var(--color-rf-fg)]">{title}</div>
      {hint && <div className="text-[11px] text-[var(--color-rf-muted)]">{hint}</div>}
    </div>
  );
}

function Panel({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <div
      className={"rounded-lg border overflow-hidden " + className}
      style={{
        background: "var(--color-rf-panel)",
        borderColor: "var(--color-rf-line)",
        animation: `rf-slide-up 500ms var(--ease-out-expo) ${delay}ms both`,
      }}
    >
      {children}
    </div>
  );
}

// ---------- Global Threat Map ----------

type ThreatKind = "critical" | "warn" | "info";
type ThreatOriginUI = { id: string; city: string; country: string; lat: number; lng: number; kind: ThreatKind; note: string; count: number };

// Equirectangular projection into a 1000x500 SVG viewBox
const project = (lat: number, lng: number) => ({
  x: ((lng + 180) / 360) * 1000,
  y: ((90 - lat) / 180) * 500,
});

// Sparse dot grid to hint at continents (mask via clipped ellipses)
const gridDots = (() => {
  const dots: Array<{ x: number; y: number }> = [];
  for (let y = 20; y <= 480; y += 12) {
    for (let x = 10; x <= 990; x += 12) dots.push({ x, y });
  }
  return dots;
})();

const landMasks: Array<{ cx: number; cy: number; rx: number; ry: number }> = [
  { cx: 200, cy: 170, rx: 130, ry: 90 },
  { cx: 290, cy: 340, rx: 55, ry: 110 },
  { cx: 500, cy: 160, rx: 90, ry: 70 },
  { cx: 540, cy: 300, rx: 90, ry: 130 },
  { cx: 700, cy: 200, rx: 180, ry: 110 },
  { cx: 830, cy: 380, rx: 55, ry: 40 },
];
const isLand = (x: number, y: number) =>
  landMasks.some((m) => ((x - m.cx) ** 2) / (m.rx ** 2) + ((y - m.cy) ** 2) / (m.ry ** 2) <= 1);
const landDots = gridDots.filter((d) => isLand(d.x, d.y));

function GlobalThreatMap({ origins = [], hq }: { origins?: ThreatOriginUI[]; hq?: { city: string; lat: number; lng: number } | null }) {
  const [selected, setSelected] = useState<string>("");
  const [live, setLive] = useState(true);
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => {}, 2200);
    return () => clearInterval(id);
  }, [live]);

  const hqPt = hq ? project(hq.lat, hq.lng) : null;
  const active = origins.find((t) => t.id === selected) ?? origins[0];
  const kindColor = (k: ThreatKind) =>
    k === "critical" ? "var(--color-rf-critical)" : k === "warn" ? "var(--color-rf-medium)" : "var(--color-rf-info)";

  return (
    <div className="grid grid-cols-12">
      <div className="col-span-9 relative border-r" style={{ borderColor: "var(--color-rf-line)" }}>
        <div className="p-4 flex items-center justify-between">
          <div>
            <div className="text-[13px] font-semibold text-[var(--color-rf-fg)]">Global threat map</div>
            <div className="text-[11px] text-[var(--color-rf-muted)]">Correlated origin geolocation · last 24h</div>
          </div>
          <div className="flex items-center gap-2">
            {(["24h", "7d", "30d"] as const).map((r, i) => (
              <button
                key={r}
                type="button"
                onClick={() => toast(`Range · ${r}`, { description: "Threat map window updated." })}
                className={"h-7 px-2 rounded text-[11px] font-display border " + (i === 0 ? "text-[var(--color-rf-fg)] bg-[var(--color-rf-elev)] border-[var(--color-rf-line-strong)]" : "text-[var(--color-rf-fg-dim)] border-transparent hover:bg-white/[0.03]")}
              >
                {r}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setLive((v) => !v)}
              className="h-7 px-2 rounded text-[11px] font-display border flex items-center gap-1.5 text-[var(--color-rf-fg-dim)] hover:text-[var(--color-rf-fg)]"
              style={{ borderColor: "var(--color-rf-line-strong)" }}
            >
              <span className="size-1.5 rounded-full" style={{ background: live ? "var(--color-rf-low)" : "var(--color-rf-muted)", animation: live ? "rf-pulse-dot 1.8s ease-out infinite" : undefined }} />
              {live ? "LIVE" : "PAUSED"}
            </button>
          </div>
        </div>

        <div className="px-4 pb-4">
          <div className="relative rounded-md overflow-hidden border" style={{ borderColor: "var(--color-rf-line)", background: "var(--color-rf-bg)" }}>
            <svg viewBox="0 0 1000 500" className="block w-full h-[340px]" preserveAspectRatio="xMidYMid meet">
              {/* graticule */}
              <g stroke="var(--color-rf-line)" strokeWidth={0.5}>
                {[100, 200, 300, 400].map((y) => <line key={"h" + y} x1={0} x2={1000} y1={y} y2={y} />)}
                {[125, 250, 375, 500, 625, 750, 875].map((x) => <line key={"v" + x} x1={x} x2={x} y1={0} y2={500} />)}
              </g>
              {/* land dots */}
              <g fill="var(--color-rf-accent)" opacity={0.35}>
                {landDots.map((d, i) => (
                  <circle key={i} cx={d.x} cy={d.y} r={1.1} />
                ))}
              </g>
              {/* connection arcs from origin -> HQ */}
              {hqPt && (
              <g fill="none" stroke="var(--color-rf-accent)" strokeWidth={0.8} opacity={0.55}>
                {origins.map((t) => {
                  const p = project(t.lat, t.lng);
                  const mx = (p.x + hqPt.x) / 2;
                  const my = Math.min(p.y, hqPt.y) - 80;
                  return (
                    <path
                      key={t.id}
                      d={`M ${p.x} ${p.y} Q ${mx} ${my} ${hqPt.x} ${hqPt.y}`}
                      stroke={kindColor(t.kind)}
                      strokeDasharray="3 4"
                      opacity={selected === t.id ? 0.95 : 0.35}
                    />
                  );
                })}
              </g>
              )}
              {/* HQ marker */}
              {hqPt && (
              <g>
                <circle cx={hqPt.x} cy={hqPt.y} r={14} fill="none" stroke="var(--color-rf-accent)" strokeWidth={1}>
                  <animate attributeName="r" values="4;18;4" dur="2.6s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.9;0;0.9" dur="2.6s" repeatCount="indefinite" />
                </circle>
                <circle cx={hqPt.x} cy={hqPt.y} r={4} fill="var(--color-rf-accent)" />
                <text x={hqPt.x + 8} y={hqPt.y - 8} fontSize={9} fill="var(--color-rf-fg)" className="font-display">HQ{hq?.city ? ` · ${hq.city}` : ""}</text>
              </g>
              )}
              {/* threat markers */}
              {origins.map((t, i) => {
                const p = project(t.lat, t.lng);
                const c = kindColor(t.kind);
                const r = t.kind === "critical" ? 4 : t.kind === "warn" ? 3.4 : 2.8;
                const delay = ((i % 5) * 0.3).toFixed(2) + "s";
                return (
                  <g key={t.id} onClick={() => setSelected(t.id)} style={{ cursor: "pointer" }}>
                    <circle cx={p.x} cy={p.y} r={r + 8} fill={c} opacity={0.15}>
                      <animate attributeName="r" values={`${r};${r + 12};${r}`} dur="2.4s" repeatCount="indefinite" begin={delay} />
                      <animate attributeName="opacity" values="0.35;0;0.35" dur="2.4s" repeatCount="indefinite" begin={delay} />
                    </circle>
                    <circle cx={p.x} cy={p.y} r={r} fill={c} stroke={selected === t.id ? "var(--color-rf-fg)" : "none"} strokeWidth={1} />
                    <text x={p.x + 6} y={p.y - 6} fontSize={8} fill="var(--color-rf-fg-dim)" className="font-display">{t.city}</text>
                  </g>
                );
              })}
            </svg>

            {/* legend */}
            <div className="absolute bottom-2 left-2 flex items-center gap-3 rounded border px-2 py-1 text-[10px] font-display text-[var(--color-rf-fg-dim)]" style={{ background: "var(--color-rf-surface)", borderColor: "var(--color-rf-line-strong)" }}>
              <span className="flex items-center gap-1"><span className="size-1.5 rounded-full" style={{ background: "var(--color-rf-critical)" }} /> critical</span>
              <span className="flex items-center gap-1"><span className="size-1.5 rounded-full" style={{ background: "var(--color-rf-medium)" }} /> warn</span>
              <span className="flex items-center gap-1"><span className="size-1.5 rounded-full" style={{ background: "var(--color-rf-info)" }} /> info</span>
            </div>
            <div className="absolute bottom-2 right-2 rounded border px-2 py-1 text-[10px] font-display text-[var(--color-rf-muted)]" style={{ background: "var(--color-rf-surface)", borderColor: "var(--color-rf-line-strong)" }}>
              {origins.reduce((s, t) => s + t.count, 0).toLocaleString()} events
            </div>
          </div>
        </div>
      </div>

      <div className="col-span-3 p-4 flex flex-col">
        <div className="text-[11px] uppercase tracking-wider text-[var(--color-rf-muted)]">Top origins</div>
        <div className="mt-2 flex-1 space-y-1 overflow-y-auto max-h-[340px] pr-1">
          {origins
            .slice()
            .sort((a, b) => b.count - a.count)
            .map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelected(t.id)}
                className={"w-full text-left rounded-md border px-2.5 py-2 transition-colors " + (selected === t.id ? "bg-[var(--color-rf-elev)]" : "hover:bg-white/[0.03]")}
                style={{ borderColor: selected === t.id ? "var(--color-rf-line-strong)" : "var(--color-rf-line)" }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="size-1.5 rounded-full shrink-0" style={{ background: kindColor(t.kind) }} />
                    <span className="text-[12px] text-[var(--color-rf-fg)] truncate">{t.city}</span>
                    <span className="text-[10px] font-display text-[var(--color-rf-muted)]">{t.country}</span>
                  </div>
                  <span className="text-[10.5px] font-display text-[var(--color-rf-fg-dim)]">{t.count.toLocaleString()}</span>
                </div>
                <div className="mt-0.5 text-[10.5px] text-[var(--color-rf-muted)] truncate">{t.note}</div>
              </button>
            ))}
          {origins.length === 0 && (
            <div className="text-[11.5px] text-[var(--color-rf-muted)] py-4 text-center">No threat activity detected.</div>
          )}
        </div>

        <div className="mt-3 pt-3 border-t" style={{ borderColor: "var(--color-rf-line)" }}>
          <div className="text-[11px] text-[var(--color-rf-muted)]">Selected</div>
          <div className="mt-1 text-[13px] text-[var(--color-rf-fg)] font-display">{active ? `${active.city}, ${active.country}` : "—"}</div>
          <div className="text-[11px] text-[var(--color-rf-fg-dim)]">{active ? active.note : "No origin selected"}</div>
          <button
            type="button"
            disabled={!active}
            onClick={() => active && toast(`Blocked ${active.city} · ${active.country}`, { description: `${active.count.toLocaleString()} events sinkholed at edge.` })}
            className="mt-2 w-full h-8 rounded-md text-[11.5px] font-semibold text-[var(--color-rf-bg)] disabled:opacity-50"
            style={{ background: "var(--color-rf-accent)" }}
          >
            Block origin at edge
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------- Module Views ----------

function ModuleView({ name }: { name: string }) {
  switch (name) {
    case "Discovery":      return <DiscoveryView />;
    case "Assets":         return <AssetsView />;
    case "Findings":       return <FindingsView />;
    case "Attack Surface": return <AttackSurfaceView />;
    case "OSINT":          return <OsintView />;
    case "Sources":        return <SourcesView />;
    case "Reports":        return <ReportsView />;
    case "Team":           return <TeamView />;
    case "Settings":       return <SettingsView />;
    default:               return null;
  }
}

function ViewShell({ title, subtitle, action, children }: { title: string; subtitle: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="p-5 space-y-3">
      <div className="flex items-end justify-between">
        <div>
          <div className="text-[16px] font-semibold text-[var(--color-rf-fg)] tracking-tight">{title}</div>
          <div className="text-[11.5px] text-[var(--color-rf-muted)]">{subtitle}</div>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function primaryBtn(label: string, onClick: () => void, Icon?: React.ComponentType<{ className?: string }>) {
  return (
    <button type="button" onClick={onClick} className="h-9 px-3 rounded-md text-[12px] font-semibold flex items-center gap-1.5 text-[var(--color-rf-bg)] hover:brightness-110 transition" style={{ background: "var(--color-rf-accent)" }}>
      {Icon && <Icon className="size-3.5" />} {label}
    </button>
  );
}

function ghostBtn(label: string, onClick: () => void, Icon?: React.ComponentType<{ className?: string }>) {
  return (
    <button type="button" onClick={onClick} className="h-9 px-3 rounded-md text-[12px] font-medium flex items-center gap-1.5 border text-[var(--color-rf-fg-dim)] hover:text-[var(--color-rf-fg)] hover:bg-white/[0.03]" style={{ borderColor: "var(--color-rf-line-strong)" }}>
      {Icon && <Icon className="size-3.5" />} {label}
    </button>
  );
}

function DiscoveryView() {
  const recon = useRecon();
  const [running, setRunning] = useState(false);
  const [depth, setDepth] = useState(3);
  const [passive, setPassive] = useState(true);
  const stages = recon?.discoveryStages ?? [
    { s: "DNS enumeration", pct: 0, hits: 0 },
    { s: "Certificate transparency", pct: 0, hits: 0 },
    { s: "Passive DNS", pct: 0, hits: 0 },
    { s: "Port sweep · top-1000", pct: 0, hits: 0 },
    { s: "HTTP fingerprinting", pct: 0, hits: 0 },
    { s: "Screenshot capture", pct: 0, hits: 0 },
    { s: "OSINT correlation", pct: 0, hits: 0 },
  ];
  return (
    <ViewShell
      title="Discovery pipeline"
      subtitle="Multi-stage asset enumeration"
      action={
        <div className="flex items-center gap-2">
          {ghostBtn(passive ? "Passive: ON" : "Passive: OFF", () => { setPassive((v) => !v); toast(`Passive mode ${!passive ? "enabled" : "disabled"}`); }, Zap)}
          {primaryBtn(running ? "Running…" : "Start pipeline", () => { if (running) return; setRunning(true); toast.success("Discovery started"); setTimeout(() => { setRunning(false); toast("Discovery completed"); }, 3200); }, Radar)}
        </div>
      }
    >
      <div className="grid grid-cols-12 gap-3">
        <Panel className="col-span-8 p-4">
          <PanelHeader title="Stages" hint="Live progress across enumeration stages" />
          <div className="mt-3 space-y-3">
            {stages.map((st) => (
              <div key={st.s}>
                <div className="flex justify-between text-[11.5px]">
                  <span className="text-[var(--color-rf-fg-dim)]">{st.s}</span>
                  <span className="font-display text-[var(--color-rf-muted)]">{st.hits} hits · {st.pct}%</span>
                </div>
                <div className="mt-1 h-1.5 rounded-sm overflow-hidden" style={{ background: "var(--color-rf-line)" }}>
                  <div className="h-full" style={{ width: `${st.pct}%`, background: st.pct === 100 ? "var(--color-rf-low)" : "var(--color-rf-accent)", transition: "width 400ms var(--ease-out-expo)" }} />
                </div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel className="col-span-4 p-4">
          <PanelHeader title="Scan profile" hint="Adjust depth and modules" />
          <div className="mt-4 space-y-3">
            <div>
              <div className="text-[11px] text-[var(--color-rf-muted)]">Depth</div>
              <div className="mt-1 flex gap-1.5">
                {[1,2,3,4,5].map((d) => (
                  <button key={d} onClick={() => setDepth(d)} className={"h-7 flex-1 rounded text-[11.5px] font-display border " + (depth === d ? "text-[var(--color-rf-fg)] bg-[var(--color-rf-elev)] border-[var(--color-rf-line-strong)]" : "text-[var(--color-rf-fg-dim)] border-transparent hover:bg-white/[0.03]")}>{d}</button>
                ))}
              </div>
            </div>
            <div className="pt-2 border-t space-y-1.5" style={{ borderColor: "var(--color-rf-line)" }}>
              {["DNS & PDNS", "Cert Transparency", "Port scanning", "HTTP probes", "Screenshotting", "OSINT leaks"].map((m) => (
                <label key={m} className="flex items-center gap-2 text-[11.5px] text-[var(--color-rf-fg-dim)] cursor-pointer">
                  <input type="checkbox" defaultChecked className="accent-[var(--color-rf-accent)]" /> {m}
                </label>
              ))}
            </div>
          </div>
        </Panel>
      </div>
    </ViewShell>
  );
}

function AssetsView() {
  const recon = useRecon();
  const assets = recon?.assets ?? emptyAssets;
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("All");
  const types: string[] = ["All", ...Array.from(new Set(assets.map((a) => a.type)))];

  const rows = assets.filter((a) =>
    (typeFilter === "All" || a.type === typeFilter) &&
    (query === "" || a.host.includes(query) || a.ip.includes(query) || a.tech.toLowerCase().includes(query.toLowerCase()))
  );
  return (
    <ViewShell
      title="Asset inventory"
      subtitle={`${assets.length.toLocaleString()} unique assets · deduplicated across sources`}
      action={
        <div className="flex items-center gap-2">
          {ghostBtn("Export CSV", () => toast("Export queued", { description: "CSV will be emailed to your workspace." }), FileText)}
          {primaryBtn("Add asset", () => toast.success("Asset registry open"), Server)}
        </div>
      }
    >
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 h-9 px-3 rounded-md border flex-1 max-w-md" style={{ background: "var(--color-rf-bg)", borderColor: "var(--color-rf-line-strong)" }}>
          <Search className="size-3.5 text-[var(--color-rf-muted)]" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter host, IP, or fingerprint…" className="flex-1 bg-transparent outline-none text-[12.5px] text-[var(--color-rf-fg)] placeholder:text-[var(--color-rf-muted)] font-display" />
        </div>
        <div className="flex items-center gap-1">
          {types.map((t) => (
            <Chip key={t} label={t} active={typeFilter === t} onClick={() => setTypeFilter(t)} />
          ))}
        </div>
      </div>
      <Panel className="p-0">
        <table className="w-full text-[12px]">
          <thead>
            <tr className="text-[10px] uppercase tracking-wider text-[var(--color-rf-muted)]">
              <th className="text-left font-medium py-2 px-4">Host</th>
              <th className="text-left font-medium py-2 px-4">IP</th>
              <th className="text-left font-medium py-2 px-4">Type</th>
              <th className="text-left font-medium py-2 px-4">Ports</th>
              <th className="text-left font-medium py-2 px-4">Fingerprint</th>
              <th className="text-right font-medium py-2 px-4 pr-5">Risk</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.host} className="border-t hover:bg-white/[0.02]" style={{ borderColor: "var(--color-rf-line)" }}>
                <td className="py-2.5 px-4 font-display text-[11.5px] text-[var(--color-rf-fg)]">{a.host}</td>
                <td className="py-2.5 px-4 font-display text-[11.5px] text-[var(--color-rf-fg-dim)]">{a.ip}</td>
                <td className="py-2.5 px-4"><span className="text-[10px] font-display px-1.5 py-0.5 rounded border text-[var(--color-rf-fg-dim)]" style={{ borderColor: "var(--color-rf-line-strong)" }}>{a.type}</span></td>
                <td className="py-2.5 px-4 font-display text-[11.5px] text-[var(--color-rf-fg-dim)]">{a.ports}</td>
                <td className="py-2.5 px-4 text-[11.5px] text-[var(--color-rf-fg-dim)]">{a.tech}</td>
                <td className="py-2.5 px-4 pr-5">
                  <div className="flex items-center justify-end gap-2">
                    <div className="w-16 h-1 rounded-sm" style={{ background: "var(--color-rf-line)" }}>
                      <div className="h-full rounded-sm" style={{ width: `${a.risk}%`, background: a.risk >= 85 ? "var(--color-rf-critical)" : a.risk >= 60 ? "var(--color-rf-high)" : "var(--color-rf-low)" }} />
                    </div>
                    <span className="font-display text-[11.5px] w-6 text-right text-[var(--color-rf-fg)]">{a.risk}</span>
                    <button onClick={() => toast(`Inspecting ${a.host}`)} className="text-[10.5px] text-[var(--color-rf-accent)] hover:underline">Inspect</button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={6} className="py-6 text-center text-[12px] text-[var(--color-rf-muted)]">No assets match your filters.</td></tr>
            )}
          </tbody>
        </table>
      </Panel>
    </ViewShell>
  );
}

function FindingsView() {
  const recon = useRecon();
  const findings = recon?.findings ?? emptyFindings;
  const [sev, setSev] = useState<Sev | "all">("all");
  const rows = findings.filter((f) => sev === "all" || f.sev === sev);
  return (
    <ViewShell
      title="Prioritized findings"
      subtitle="Correlated across all intelligence sources"
      action={
        <div className="flex items-center gap-2">
          {ghostBtn("Bulk triage", () => toast("Triage queue opened"), Filter)}
          {primaryBtn("Export report", () => toast.success("Report generated"), FileText)}
        </div>
      }
    >
      <div className="flex items-center gap-1.5">
        {(["all", "critical", "high", "medium", "low", "info"] as const).map((s) => (
          <Chip key={s} label={s === "all" ? "All" : sevMeta[s].label} active={sev === s} onClick={() => setSev(s)} />
        ))}
      </div>
      <Panel className="p-0">
        <table className="w-full text-[12px]">
          <thead>
            <tr className="text-[10px] uppercase tracking-wider text-[var(--color-rf-muted)]">
              <th className="text-left font-medium py-2 px-4">ID</th>
              <th className="text-left font-medium py-2 px-4">Severity</th>
              <th className="text-left font-medium py-2 px-4">Finding</th>
              <th className="text-left font-medium py-2 px-4">Asset</th>
              <th className="text-left font-medium py-2 px-4">Source</th>
              <th className="text-right font-medium py-2 px-4 pr-5">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((f) => (
              <tr key={f.id} className="border-t hover:bg-white/[0.02]" style={{ borderColor: "var(--color-rf-line)" }}>
                <td className="py-2.5 px-4 font-display text-[11.5px] text-[var(--color-rf-muted)]">{f.id}</td>
                <td className="py-2.5 px-4">
                  <span className={"inline-flex items-center gap-1.5 text-[10px] font-display font-semibold px-1.5 py-0.5 rounded ring-1 " + sevMeta[f.sev].bg + " " + sevMeta[f.sev].color + " " + sevMeta[f.sev].ring}>
                    <span className="size-1.5 rounded-full" style={{ background: "currentColor" }} />{sevMeta[f.sev].label}
                  </span>
                </td>
                <td className="py-2.5 px-4">
                  <div className="text-[var(--color-rf-fg)]">{f.title}</div>
                  {f.cve && <div className="text-[10px] font-display text-[var(--color-rf-muted)] mt-0.5">{f.cve}</div>}
                </td>
                <td className="py-2.5 px-4 font-display text-[11.5px] text-[var(--color-rf-fg-dim)]">{f.asset}</td>
                <td className="py-2.5 px-4 text-[11.5px] text-[var(--color-rf-fg-dim)]">{f.source}</td>
                <td className="py-2.5 px-4 pr-5 text-right">
                  <div className="inline-flex gap-1.5">
                    <button onClick={() => toast.success(`${f.id} assigned to you`)} className="text-[10.5px] text-[var(--color-rf-accent)] hover:underline">Assign</button>
                    <button onClick={() => toast(`${f.id} · triage opened`)} className="text-[10.5px] text-[var(--color-rf-fg-dim)] hover:text-[var(--color-rf-fg)]">Triage</button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={6} className="py-6 text-center text-[12px] text-[var(--color-rf-muted)]">No findings yet.</td></tr>
            )}
          </tbody>
        </table>
      </Panel>
    </ViewShell>
  );
}

function AttackSurfaceView() {
  const recon = useRecon();
  const s = recon?.attackSurface;
  const buckets = [
    { icon: Globe, label: "Domains", val: s?.domains ?? 0 },
    { icon: Server, label: "Subdomains", val: s?.subdomains ?? 0 },
    { icon: Network, label: "IPs", val: s?.ips ?? 0 },
    { icon: Lock, label: "Certificates", val: s?.certs ?? 0 },
    { icon: Terminal, label: "Services", val: s?.services ?? 0 },
    { icon: AlertTriangle, label: "CVEs", val: s?.cves ?? 0 },
  ];
  const mitre = recon?.mitre ?? [
    { t: "T1595", n: "Active Scanning", c: 0 },
    { t: "T1590", n: "Gather Victim Network", c: 0 },
    { t: "T1596", n: "Search Open Sources", c: 0 },
    { t: "T1078", n: "Valid Accounts", c: 0 },
    { t: "T1190", n: "Exploit Public-Facing App", c: 0 },
    { t: "T1046", n: "Network Service Scan", c: 0 },
    { t: "T1210", n: "Exploit Remote Services", c: 0 },
    { t: "T1071", n: "Application Layer Protocol", c: 0 },
  ];
  return (
    <ViewShell title="Attack surface" subtitle="Externally reachable inventory · continuously mapped">
      <div className="grid grid-cols-6 gap-3">
        {buckets.map((b) => (
          <Panel key={b.label} className="p-4">
            <div className="flex items-center justify-between">
              <b.icon className="size-4 text-[var(--color-rf-accent)]" />
              <span className="text-[10.5px] font-display text-[var(--color-rf-fg-dim)]">{recon ? "live" : "—"}</span>
            </div>
            <div className="mt-2 text-2xl font-semibold font-display text-[var(--color-rf-fg)]">{b.val}</div>
            <div className="text-[11px] text-[var(--color-rf-muted)]">{b.label}</div>
          </Panel>
        ))}
      </div>
      <Panel className="p-0"><GlobalThreatMap origins={recon?.threatOrigins ?? []} hq={recon?.hq ?? null} /></Panel>
      <Panel className="p-4">
        <PanelHeader title="MITRE ATT&CK coverage" hint="Techniques observed against your surface" />
        <div className="mt-3 grid grid-cols-4 gap-2">
          {mitre.map((m) => (
            <div key={m.t} className="rounded-md border p-2.5" style={{ borderColor: "var(--color-rf-line)", background: "var(--color-rf-bg)" }}>
              <div className="flex items-center justify-between">
                <span className="font-display text-[11px] text-[var(--color-rf-accent)]">{m.t}</span>
                <span className="font-display text-[11px] text-[var(--color-rf-fg-dim)]">{m.c}</span>
              </div>
              <div className="mt-1 text-[11.5px] text-[var(--color-rf-fg-dim)]">{m.n}</div>
            </div>
          ))}
        </div>
      </Panel>
    </ViewShell>
  );
}

function OsintView() {
  const recon = useRecon();
  const leaks = recon?.osintLeaks ?? [];
  const summary = recon?.osintSummary ?? [
    { l: "Breach corpora hits", v: 0 },
    { l: "Paste site mentions", v: 0 },
    { l: "Code search matches", v: 0 },
    { l: "Social handles", v: 0 },
    { l: "Archived artifacts", v: 0 },
  ];
  const riskColor = (r: string) => r === "critical" ? "var(--color-rf-critical)" : r === "high" ? "var(--color-rf-high)" : r === "medium" ? "var(--color-rf-medium)" : "var(--color-rf-low)";
  return (
    <ViewShell title="OSINT & leak surface" subtitle="Passive intelligence gathered from public sources"
      action={primaryBtn("Refresh sources", () => toast.success("OSINT sources refreshed"), Radar)}>
      <div className="grid grid-cols-12 gap-3">
        <Panel className="col-span-8 p-0">
          <div className="p-4 border-b" style={{ borderColor: "var(--color-rf-line)" }}>
            <PanelHeader title="Leaked records" hint="Correlated across breach and paste corpora" />
          </div>
          <table className="w-full text-[12px]">
            <tbody>
              {leaks.map((l, i) => (
                <tr key={i} className="border-t" style={{ borderColor: "var(--color-rf-line)" }}>
                  <td className="py-2.5 px-4 w-32 text-[11.5px] text-[var(--color-rf-fg-dim)]">{l.src}</td>
                  <td className="py-2.5 px-4 font-display text-[11.5px] text-[var(--color-rf-fg)]">{l.record}</td>
                  <td className="py-2.5 px-4 text-[11.5px] text-[var(--color-rf-muted)]">{l.ctx}</td>
                  <td className="py-2.5 px-4 pr-5 text-right">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-display font-semibold px-1.5 py-0.5 rounded ring-1" style={{ color: riskColor(l.risk), boxShadow: `inset 0 0 0 1px ${riskColor(l.risk)}30`, background: `${riskColor(l.risk)}15` }}>
                      {l.risk.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
              {leaks.length === 0 && (
                <tr><td colSpan={4} className="py-6 text-center text-[12px] text-[var(--color-rf-muted)]">No leaked records found.</td></tr>
              )}
            </tbody>
          </table>
        </Panel>
        <Panel className="col-span-4 p-4">
          <PanelHeader title="Signals summary" hint="Last 30 days" />
          <div className="mt-3 space-y-2">
            {summary.map((r) => (
              <div key={r.l} className="flex items-center justify-between text-[11.5px]">
                <span className="text-[var(--color-rf-fg-dim)]">{r.l}</span>
                <span className="font-display text-[var(--color-rf-fg)]">{r.v}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </ViewShell>
  );
}

function SourcesView() {
  const recon = useRecon();
  const sources = recon?.sources ?? emptySources;
  return (
    <ViewShell title="Intelligence sources" subtitle="Configure keys, quotas, and cadence"
      action={primaryBtn("Add source", () => toast.success("Source registry opened"), Database)}>
      <div className="grid grid-cols-3 gap-3">
        {sources.map((s) => {
          const dot = s.status === "ok" ? "var(--color-rf-low)" : s.status === "warn" ? "var(--color-rf-medium)" : "var(--color-rf-muted)";
          return (
            <Panel key={s.name} className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="size-2 rounded-full" style={{ background: dot, boxShadow: `0 0 8px ${dot}` }} />
                  <span className="text-[13px] text-[var(--color-rf-fg)]">{s.name}</span>
                </div>
                <span className="text-[10px] font-display px-1.5 py-0.5 rounded uppercase" style={{ background: `${dot}20`, color: dot }}>{s.status}</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <div className="text-[var(--color-rf-muted)]">Latency</div>
                  <div className="font-display text-[var(--color-rf-fg)]">{s.latency ? `${s.latency}ms` : "idle"}</div>
                </div>
                <div>
                  <div className="text-[var(--color-rf-muted)]">Hits · 24h</div>
                  <div className="font-display text-[var(--color-rf-fg)]">{s.hits.toLocaleString()}</div>
                </div>
              </div>
              <div className="mt-3 flex gap-1.5">
                <button onClick={() => toast(`${s.name} · test ping ok`)} className="flex-1 h-7 text-[11px] rounded border text-[var(--color-rf-fg-dim)] hover:text-[var(--color-rf-fg)]" style={{ borderColor: "var(--color-rf-line-strong)" }}>Test</button>
                <button onClick={() => toast.success(`${s.name} configuration saved`)} className="flex-1 h-7 text-[11px] rounded text-[var(--color-rf-bg)]" style={{ background: "var(--color-rf-accent)" }}>Configure</button>
              </div>
            </Panel>
          );
        })}
        {sources.length === 0 && (
          <div className="col-span-3 py-8 text-center text-[12px] text-[var(--color-rf-muted)]">No sources configured yet.</div>
        )}
      </div>
    </ViewShell>
  );
}

function ReportsView() {
  const recon = useRecon();
  const reports = recon ? [
    { name: `Recon summary — ${recon.target}`, author: "Automated", when: "just now", pages: 12, status: "Published" },
    { name: `Attack surface — ${recon.target}`, author: "Automated", when: "just now", pages: 8, status: "Draft" },
  ] : [];
  return (
    <ViewShell title="Reports" subtitle="Generated deliverables and evidence packs"
      action={primaryBtn("New report", () => toast.success("Report builder opened"), FileText)}>
      <Panel className="p-0">
        <table className="w-full text-[12px]">
          <thead>
            <tr className="text-[10px] uppercase tracking-wider text-[var(--color-rf-muted)]">
              <th className="text-left font-medium py-2 px-4">Report</th>
              <th className="text-left font-medium py-2 px-4">Author</th>
              <th className="text-left font-medium py-2 px-4">Updated</th>
              <th className="text-left font-medium py-2 px-4">Pages</th>
              <th className="text-left font-medium py-2 px-4">Status</th>
              <th className="text-right font-medium py-2 px-4 pr-5">Actions</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r.name} className="border-t" style={{ borderColor: "var(--color-rf-line)" }}>
                <td className="py-2.5 px-4 text-[var(--color-rf-fg)]">{r.name}</td>
                <td className="py-2.5 px-4 text-[11.5px] text-[var(--color-rf-fg-dim)]">{r.author}</td>
                <td className="py-2.5 px-4 font-display text-[11.5px] text-[var(--color-rf-muted)]">{r.when}</td>
                <td className="py-2.5 px-4 font-display text-[11.5px] text-[var(--color-rf-fg-dim)]">{r.pages}</td>
                <td className="py-2.5 px-4">
                  <span className="text-[10px] font-display px-1.5 py-0.5 rounded" style={{ background: r.status === "Published" ? "var(--color-rf-low)20" : "var(--color-rf-medium)20", color: r.status === "Published" ? "var(--color-rf-low)" : "var(--color-rf-medium)" }}>{r.status}</span>
                </td>
                <td className="py-2.5 px-4 pr-5 text-right">
                  <div className="inline-flex gap-2">
                    <button onClick={() => toast(`Opening ${r.name}`)} className="text-[10.5px] text-[var(--color-rf-accent)] hover:underline">Open</button>
                    <button onClick={() => toast.success("PDF export queued")} className="text-[10.5px] text-[var(--color-rf-fg-dim)] hover:text-[var(--color-rf-fg)]">PDF</button>
                  </div>
                </td>
              </tr>
            ))}
            {reports.length === 0 && (
              <tr><td colSpan={6} className="py-6 text-center text-[12px] text-[var(--color-rf-muted)]">No reports yet.</td></tr>
            )}
          </tbody>
        </table>
      </Panel>
    </ViewShell>
  );
}

function TeamView() {
  const members = [
    { n: "Alex Chen", r: "Lead analyst", s: "online" },
    { n: "Priya Rao", r: "Threat intel", s: "online" },
    { n: "Marco Silva", r: "Red team", s: "idle" },
    { n: "Sara Kim", r: "SOC engineer", s: "offline" },
  ];
  const dot = (s: string) => s === "online" ? "var(--color-rf-low)" : s === "idle" ? "var(--color-rf-medium)" : "var(--color-rf-muted)";
  return (
    <ViewShell title="Team" subtitle="Workspace members and role assignments"
      action={primaryBtn("Invite member", () => toast.success("Invitation link copied"), Users)}>
      <div className="grid grid-cols-2 gap-3">
        {members.map((m) => (
          <Panel key={m.n} className="p-4">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full grid place-items-center text-[12px] font-semibold text-[var(--color-rf-accent)]" style={{ background: "var(--color-rf-elev)" }}>{m.n.split(" ").map((p) => p[0]).join("")}</div>
              <div className="flex-1">
                <div className="text-[13px] text-[var(--color-rf-fg)]">{m.n}</div>
                <div className="text-[11px] text-[var(--color-rf-muted)]">{m.r}</div>
              </div>
              <span className="flex items-center gap-1.5 text-[10.5px] font-display uppercase" style={{ color: dot(m.s) }}>
                <span className="size-1.5 rounded-full" style={{ background: dot(m.s) }} />{m.s}
              </span>
            </div>
            <div className="mt-3 flex gap-1.5">
              <button onClick={() => toast(`Messaging ${m.n}`)} className="flex-1 h-7 text-[11px] rounded border text-[var(--color-rf-fg-dim)] hover:text-[var(--color-rf-fg)]" style={{ borderColor: "var(--color-rf-line-strong)" }}>Message</button>
              <button onClick={() => toast.success(`Role updated for ${m.n}`)} className="flex-1 h-7 text-[11px] rounded text-[var(--color-rf-bg)]" style={{ background: "var(--color-rf-accent)" }}>Manage</button>
            </div>
          </Panel>
        ))}
        {members.length === 0 && (
          <div className="col-span-2 py-8 text-center text-[12px] text-[var(--color-rf-muted)]">No team members yet.</div>
        )}
      </div>
    </ViewShell>
  );
}

function SettingsView() {
  const [notify, setNotify] = useState(true);
  const [darkOnly, setDarkOnly] = useState(true);
  const [autoScan, setAutoScan] = useState(true);
  return (
    <ViewShell title="Workspace settings" subtitle="Preferences, engagement scope, and integrations">
      <div className="grid grid-cols-2 gap-3">
        <Panel className="p-4 space-y-3">
          <PanelHeader title="General" hint="Workspace-wide preferences" />
          <Toggle label="Real-time notifications" val={notify} onChange={setNotify} />
          <Toggle label="Force dark theme" val={darkOnly} onChange={setDarkOnly} />
          <Toggle label="Automatic daily scans" val={autoScan} onChange={setAutoScan} />
          {primaryBtn("Save preferences", () => toast.success("Preferences saved"), Shield)}
        </Panel>
        <Panel className="p-4 space-y-3">
          <PanelHeader title="Engagement scope" hint="Authorized targets · read-only" />
          <div className="space-y-1.5 font-display text-[11.5px]">
            {([] as string[]).map((t) => (
              <div key={t} className="flex items-center justify-between rounded border px-2.5 py-1.5" style={{ borderColor: "var(--color-rf-line)", background: "var(--color-rf-bg)" }}>
                <span className="text-[var(--color-rf-fg-dim)]">{t}</span>
                <span className="text-[10px] text-[var(--color-rf-low)]">AUTHORIZED</span>
              </div>
            ))}
            <div className="text-[11.5px] text-[var(--color-rf-muted)] py-2">No authorized targets configured.</div>
          </div>
          {ghostBtn("Request scope change", () => toast("Scope change request submitted"), FileText)}
        </Panel>
      </div>
    </ViewShell>
  );
}

function Toggle({ label, val, onChange }: { label: string; val: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between cursor-pointer">
      <span className="text-[12px] text-[var(--color-rf-fg-dim)]">{label}</span>
      <button type="button" onClick={() => onChange(!val)} className="h-5 w-9 rounded-full relative transition-colors" style={{ background: val ? "var(--color-rf-accent)" : "var(--color-rf-line-strong)" }}>
        <span className="absolute top-0.5 size-4 rounded-full bg-white transition-all" style={{ left: val ? "18px" : "2px" }} />
      </button>
    </label>
  );
}