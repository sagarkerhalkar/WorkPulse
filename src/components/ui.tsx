"use client";

import clsx from "clsx";
import { animate, motion, useInView, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PRIORITY_LABEL, STATUS_LABEL, type Priority, type Status } from "@/lib/types";

export function Reveal({ children, delay = 0, className, y = 24 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Card that tilts in 3D toward the cursor. */
export function TiltCard({ children, className, intensity = 10 }: { children: ReactNode; className?: string; intensity?: number }) {
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const rx = useSpring(useTransform(y, [0, 1], [intensity, -intensity]), { stiffness: 200, damping: 20 });
  const ry = useSpring(useTransform(x, [0, 1], [-intensity, intensity]), { stiffness: 200, damping: 20 });
  const glow = useTransform([x, y], ([gx, gy]: number[]) => `radial-gradient(420px circle at ${gx * 100}% ${gy * 100}%, rgba(99,102,241,.2), transparent 60%)`);
  return (
    <div style={{ perspective: 1000 }} className="h-full">
      <motion.div
        className={clsx("glass relative h-full overflow-hidden", className)}
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          x.set((e.clientX - r.left) / r.width);
          y.set((e.clientY - r.top) / r.height);
        }}
        onMouseLeave={() => {
          x.set(0.5);
          y.set(0.5);
        }}
      >
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -inset-px opacity-60"
          style={{ background: glow }}
        />
        <div style={{ transform: "translateZ(30px)" }} className="relative h-full">
          {children}
        </div>
      </motion.div>
    </div>
  );
}

export function AnimatedNumber({ value, suffix = "", decimals = 0 }: { value: number; suffix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, value, { duration: 1.4, ease: [0.22, 1, 0.36, 1], onUpdate: setShown });
    return () => c.stop();
  }, [inView, value]);
  return (
    <span ref={ref} className="tabular-nums">
      {shown.toLocaleString("en-IN", { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}
      {suffix}
    </span>
  );
}

const STATUS_STYLE: Record<Status, string> = {
  assigned: "bg-white/5 text-white/70 ring-white/15",
  acknowledged: "bg-sky-500/10 text-sky-200 ring-sky-400/25",
  in_progress: "bg-brand-500/15 text-brand-200 ring-brand-400/30",
  blocked: "bg-orange-500/15 text-orange-200 ring-orange-400/30",
  on_hold: "bg-white/5 text-white/55 ring-white/15",
  submitted: "bg-amber-500/15 text-amber-200 ring-amber-400/30",
  changes_requested: "bg-fuchsia-500/15 text-fuchsia-200 ring-fuchsia-400/30",
  approved: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30",
  cancelled: "bg-white/5 text-white/40 ring-white/10 line-through",
};
const PRIORITY_STYLE: Record<Priority, string> = {
  critical: "bg-rose-500/15 text-rose-200 ring-rose-400/30",
  high: "bg-amber-500/15 text-amber-200 ring-amber-400/30",
  medium: "bg-sky-500/10 text-sky-200 ring-sky-400/25",
  low: "bg-white/5 text-white/55 ring-white/15",
};

export function StatusBadge({ status, overdue }: { status: Status; overdue?: boolean }) {
  if (overdue)
    return <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-rose-500/15 px-2.5 py-1 text-xs font-medium text-rose-300 ring-1 ring-rose-400/30"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />Overdue</span>;
  return (
    <span className={clsx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1", STATUS_STYLE[status])}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function PriorityTag({ priority }: { priority: Priority }) {
  return <span className={clsx("inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1", PRIORITY_STYLE[priority])}>{PRIORITY_LABEL[priority]}</span>;
}

export function Progress({ value, tone = "brand", className }: { value: number; tone?: "brand" | "good" | "bad"; className?: string }) {
  const bar = tone === "good" ? "bg-emerald-400" : tone === "bad" ? "bg-rose-400" : "bg-gradient-to-r from-brand-500 to-aqua-400";
  return (
    <div className={clsx("h-1.5 overflow-hidden rounded-full bg-white/[0.07]", className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className={clsx("h-full rounded-full", bar)} initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
    </div>
  );
}

/** Compact tabs: keeps pages short instead of one long scroll. */
export function Tabs({ tabs, initial, className }: { tabs: { key: string; label: ReactNode; count?: number; content: ReactNode }[]; initial?: string; className?: string }) {
  const [active, setActive] = useState(initial ?? tabs[0]?.key);
  const current = tabs.find((t) => t.key === active) ?? tabs[0];
  return (
    <div className={clsx("min-w-0", className)}>
      <div role="tablist" className="no-scrollbar -mx-1 flex max-w-full gap-1 overflow-x-auto px-1 pb-1">
        {tabs.map((t) => (
          <button key={t.key} role="tab" aria-selected={t.key === current?.key} onClick={() => setActive(t.key)} className={clsx("relative shrink-0 rounded-lg px-3 py-1.5 text-sm transition", t.key === current?.key ? "text-white" : "text-white/50 hover:text-white")}>
            {t.key === current?.key && <motion.span layoutId={`tab-${tabs.map((x) => x.key).join("")}`} className="absolute inset-0 rounded-lg bg-white/10" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
            <span className="relative">{t.label}{t.count != null && <span className="ml-1.5 rounded-full bg-white/10 px-1.5 text-[11px] text-white/60">{t.count}</span>}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" className="mt-3">{current?.content}</div>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-sm text-white/45">{children}</p>;
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-white/55">
      <button disabled={page <= 1} onClick={() => onPage(page - 1)} className="btn-ghost px-3 py-1.5">Previous</button>
      <span className="tabular-nums">Page {page} of {pages}</span>
      <button disabled={page >= pages} onClick={() => onPage(page + 1)} className="btn-ghost px-3 py-1.5">Next</button>
    </div>
  );
}

const AVATAR_GRADIENTS = ["from-brand-500 to-aqua-500", "from-fuchsia-500 to-brand-500", "from-amber-400 to-rose-500", "from-emerald-400 to-aqua-500", "from-sky-400 to-indigo-500", "from-rose-400 to-fuchsia-500"];

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("");
  const g = AVATAR_GRADIENTS[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % AVATAR_GRADIENTS.length];
  return (
    <span className={clsx("inline-grid shrink-0 place-items-center rounded-full bg-gradient-to-br font-semibold text-white ring-2 ring-ink-900", g)} style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {initials}
    </span>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-5 flex flex-wrap items-end justify-between gap-3 md:mb-6">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-white/55">{subtitle}</p>}
      </div>
      {action}
    </motion.div>
  );
}

export function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={{ hidden: { opacity: 0, y: 18, scale: 0.98 }, show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } } }}>
      {children}
    </motion.div>
  );
}
