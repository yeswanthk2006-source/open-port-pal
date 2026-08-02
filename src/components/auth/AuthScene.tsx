import React, { useRef } from "react";

/**
 * Shared 3D auth backdrop + tilting card frame.
 * Pure CSS: perspective grid, floating orbs, conic glow, mouse-tilt.
 */
export function AuthScene({
  accent = "var(--color-rf-accent)",
  children,
}: {
  accent?: string;
  children: React.ReactNode;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", `${(-py * 8).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(px * 10).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${(px * 40).toFixed(2)}px`);
    el.style.setProperty("--my", `${(py * 40).toFixed(2)}px`);
  };
  const onLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--mx", "0px");
    el.style.setProperty("--my", "0px");
  };

  return (
    <div
      className="relative min-h-screen w-full overflow-hidden grid place-items-center px-4 py-10"
      style={{ background: "var(--color-rf-bg)" }}
    >
      {/* Perspective grid floor */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{ perspective: "900px", perspectiveOrigin: "50% 40%" }}
      >
        <div
          className="absolute left-1/2 top-[62%] -translate-x-1/2 w-[220%] h-[120vh] opacity-[0.35]"
          style={{
            transform: "rotateX(64deg)",
            backgroundImage: `
              linear-gradient(${accent}22 1px, transparent 1px),
              linear-gradient(90deg, ${accent}22 1px, transparent 1px)
            `,
            backgroundSize: "56px 56px",
            maskImage:
              "radial-gradient(ellipse at 50% 20%, black 0%, black 40%, transparent 78%)",
            animation: "authGridScroll 14s linear infinite",
          }}
        />
      </div>

      {/* Floating orbs */}
      <div
        aria-hidden
        className="absolute -top-32 -left-24 size-[420px] rounded-full blur-3xl opacity-40"
        style={{
          background: `radial-gradient(circle, ${accent} 0%, transparent 65%)`,
          animation: "authFloatA 12s ease-in-out infinite",
        }}
      />
      <div
        aria-hidden
        className="absolute -bottom-40 -right-24 size-[520px] rounded-full blur-3xl opacity-30"
        style={{
          background: `radial-gradient(circle, ${accent} 0%, transparent 60%)`,
          animation: "authFloatB 15s ease-in-out infinite",
        }}
      />

      {/* Scanline shimmer */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent 0 3px, rgba(255,255,255,0.4) 3px 4px)",
        }}
      />

      {/* Tilt card */}
      <div
        className="relative z-10 w-full max-w-sm"
        style={{ perspective: "1200px" }}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
      >
        <div
          ref={cardRef}
          className="relative rounded-2xl p-[1.5px] transition-transform duration-200 ease-out will-change-transform"
          style={{
            transform: "rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))",
            transformStyle: "preserve-3d",
            background: `conic-gradient(from 0deg, ${accent}00, ${accent}, ${accent}00 30%, ${accent}66 55%, ${accent}00 80%)`,
            animation: "authBorderSpin 8s linear infinite",
          }}
        >
          <div
            className="rounded-2xl relative overflow-hidden"
            style={{
              background:
                "linear-gradient(180deg, color-mix(in oklab, var(--color-rf-panel) 96%, transparent), var(--color-rf-panel))",
              boxShadow: `0 30px 80px -30px ${accent}55, 0 0 0 1px var(--color-rf-line) inset`,
            }}
          >
            {/* Inner spotlight follows cursor */}
            <div
              aria-hidden
              className="absolute inset-0 pointer-events-none opacity-70"
              style={{
                background: `radial-gradient(600px circle at calc(50% + var(--mx,0px)) calc(30% + var(--my,0px)), ${accent}22, transparent 40%)`,
              }}
            />
            <div className="relative p-7">{children}</div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes authGridScroll { 0% { background-position: 0 0; } 100% { background-position: 0 56px; } }
        @keyframes authFloatA { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(40px,30px) scale(1.08); } }
        @keyframes authFloatB { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(-30px,-20px) scale(1.1); } }
        @keyframes authBorderSpin { to { --angle: 360deg; transform: rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)); } }
      `}</style>
    </div>
  );
}

export function AuthField({
  icon,
  placeholder,
  type,
  value,
  onChange,
  autoComplete,
}: {
  icon: React.ReactNode;
  placeholder: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
}) {
  return (
    <div
      className="group flex items-center gap-2 h-11 px-3 rounded-lg border transition-all duration-200 focus-within:border-[var(--color-rf-accent)] focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-rf-accent)_18%,transparent)]"
      style={{
        background: "color-mix(in oklab, var(--color-rf-bg) 70%, transparent)",
        borderColor: "var(--color-rf-line-strong)",
      }}
    >
      <span className="text-[var(--color-rf-muted)] group-focus-within:text-[var(--color-rf-accent)] transition-colors">
        {icon}
      </span>
      <input
        type={type}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="flex-1 bg-transparent outline-none text-[13.5px] text-[var(--color-rf-fg)] placeholder:text-[var(--color-rf-muted)] font-display"
      />
    </div>
  );
}