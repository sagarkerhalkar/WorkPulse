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
  not_started: "bg-white/5 text-white/70 ring-white/15",
  in_progress: "bg-brand-500/15 text-brand-200 ring-brand-400/30",
  completed: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30",
  rework: "bg-amber-500/15 text-amber-300 ring-amber-400/30",
};
const PRIORITY_STYLE: Record<Priority, string> = {
  low: "text-white/50",
  medium: "text-aqua-300",
  high: "text-amber-300",
  critical: "text-rose-300",
};

export function StatusBadge({ status, overdue }: { status: Status; overdue?: boolean }) {
  if (overdue)
    return <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2.5 py-1 text-xs font-medium text-rose-300 ring-1 ring-rose-400/30"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />Overdue</span>;
  return (
    <span className={clsx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1", STATUS_STYLE[status])}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function PriorityTag({ priority }: { priority: Priority }) {
  return <span className={clsx("text-xs font-medium", PRIORITY_STYLE[priority])}>● {PRIORITY_LABEL[priority]}</span>;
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

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-white md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 text-white/55">{subtitle}</p>}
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
