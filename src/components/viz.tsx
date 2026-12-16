"use client";

import clsx from "clsx";
import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";
import { toneFor, type Tone } from "@/lib/tone";

/* =====================================================================
   Animated, 3D data visuals (CSS 3D + SVG + Framer Motion, no WebGL),
   so they are fast on phones and work in every modern browser.
   ===================================================================== */

const TONES = {
  brand: ["#818cf8", "#22d3ee"],
  good: ["#34d399", "#22d3ee"],
  warn: ["#fbbf24", "#f97316"],
  bad: ["#fb7185", "#f43f5e"],
} as const;


function useCount(value: number, decimals = 0) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, value, { duration: 1.3, ease: [0.22, 1, 0.36, 1], onUpdate: setV });
    return () => c.stop();
  }, [inView, value]);
  return { ref, text: v.toLocaleString("en-IN", { maximumFractionDigits: decimals, minimumFractionDigits: decimals }) };
}

/* ------------------------------------------------------------- 3D pulse orb (health score) */
export function PulseOrb({ score, label = "Execution health", sub }: { score: number; label?: string; sub?: string }) {
  const reduce = useReducedMotion();
  const { ref, text } = useCount(score);
  const tone = toneFor(score, 75, 55);
  const [a, b] = TONES[tone];
  return (
    <div className="relative mx-auto grid aspect-square w-full max-w-[260px] place-items-center" style={{ perspective: 900 }} role="img" aria-label={`${label}: ${score} out of 100`}>
      <div aria-hidden className="absolute inset-[18%] rounded-full blur-2xl" style={{ background: `radial-gradient(circle, ${a}55, transparent 70%)` }} />
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          aria-hidden
          className="absolute rounded-full border"
          style={{ inset: `${8 + i * 9}%`, borderColor: i === 1 ? `${b}88` : `${a}66`, borderWidth: i === 0 ? 2 : 1, transformStyle: "preserve-3d", boxShadow: `0 0 24px ${a}33` }}
          initial={{ rotateX: 68, rotateZ: i * 40, opacity: 0 }}
          animate={reduce ? { rotateX: 68, opacity: 1 } : { rotateX: [68, 72, 68], rotateY: i % 2 ? [0, 360] : [360, 0], opacity: 1 }}
          transition={{ duration: 14 + i * 5, repeat: Infinity, ease: "linear", opacity: { duration: 0.8 } }}
        >
          <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full" style={{ background: b, boxShadow: `0 0 12px ${b}` }} />
        </motion.div>
      ))}
      <motion.div
        className="relative grid h-[46%] w-[46%] place-items-center rounded-full text-center"
        style={{ background: `radial-gradient(circle at 35% 30%, ${a}, ${b} 55%, #0a0c1b 100%)`, boxShadow: `0 20px 60px -10px ${a}88, inset 0 -10px 30px #0008, inset 0 6px 18px #fff4` }}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={reduce ? { scale: 1, opacity: 1 } : { scale: [1, 1.04, 1], opacity: 1 }}
        transition={{ scale: { duration: 3, repeat: Infinity, ease: "easeInOut" }, opacity: { duration: 0.6 } }}
      >
        <div>
          <p className="font-display text-4xl font-semibold leading-none text-white drop-shadow md:text-5xl"><span ref={ref}>{text}</span></p>
          <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.16em] text-white/80">/ 100</p>
        </div>
      </motion.div>
      <div className="absolute inset-x-0 -bottom-1 text-center">
        <p className="text-sm font-semibold">{label}</p>
        {sub && <p className="text-[11px] text-white/45">{sub}</p>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- radial gauge */
export function Gauge({ value, label, size = 112, tone, suffix = "%", decimals = 0, sub }: { value: number; label: string; size?: number; tone?: Tone; suffix?: string; decimals?: number; sub?: string }) {
  const id = useId();
  const t = tone ?? toneFor(value);
  const [a, b] = TONES[t];
  const r = 42;
  const c = 2 * Math.PI * r;
  const { ref, text } = useCount(value, decimals);
  return (
    <div className="flex flex-col items-center text-center" style={{ width: size }}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
          <defs><linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor={a} /><stop offset="100%" stopColor={b} /></linearGradient></defs>
          <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="9" />
          <motion.circle
            cx="50" cy="50" r={r} fill="none" stroke={`url(#g${id})`} strokeWidth="9" strokeLinecap="round" strokeDasharray={c}
            initial={{ strokeDashoffset: c }} whileInView={{ strokeDashoffset: c * (1 - Math.min(100, Math.max(0, value)) / 100) }} viewport={{ once: true }}
            transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
            style={{ filter: `drop-shadow(0 0 6px ${a}88)` }}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center"><p className="font-display text-xl font-semibold"><span ref={ref}>{text}</span><span className="text-xs text-white/50">{suffix}</span></p></div>
      </div>
      <p className="mt-1.5 text-xs font-medium text-white/75">{label}</p>
      {sub && <p className="text-[10px] text-white/40">{sub}</p>}
    </div>
  );
}

/* ------------------------------------------------------------- sparkline */
export function Sparkline({ data, tone = "brand", height = 36, className }: { data: number[]; tone?: Tone; height?: number; className?: string }) {
  const id = useId();
  const [a, b] = TONES[tone];
  if (data.length < 2) return <div style={{ height }} className={className} />;
  const max = Math.max(1, ...data);
  const pts = data.map((v, i) => [(i / (data.length - 1)) * 100, 100 - (v / max) * 88 - 6] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={clsx("w-full overflow-visible", className)} style={{ height }} aria-hidden>
      <defs>
        <linearGradient id={`s${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={a} stopOpacity=".45" /><stop offset="100%" stopColor={a} stopOpacity="0" /></linearGradient>
        <linearGradient id={`l${id}`} x1="0" x2="1"><stop offset="0%" stopColor={a} /><stop offset="100%" stopColor={b} /></linearGradient>
      </defs>
      <motion.path d={`${line} L100 100 L0 100 Z`} fill={`url(#s${id})`} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1, delay: 0.4 }} />
      <motion.path d={line} fill="none" stroke={`url(#l${id})`} strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.3, ease: "easeOut" }} />
    </svg>
  );
}

/* ------------------------------------------------------------- KPI tile with sparkline */
export function StatTile({ label, value, suffix = "", decimals = 0, hint, spark, tone = "brand", valueTone }: { label: string; value: number; suffix?: string; decimals?: number; hint?: string; spark?: number[]; tone?: Tone; valueTone?: string }) {
  const { ref, text } = useCount(value, decimals);
  return (
    <motion.div whileHover={{ y: -3, rotateX: 4, rotateY: -4 }} transition={{ type: "spring", stiffness: 300, damping: 20 }} style={{ transformPerspective: 800 }} className="glass relative overflow-hidden p-4">
      <div aria-hidden className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl" style={{ background: `${TONES[tone][0]}30` }} />
      <p className="text-xs text-white/55">{label}</p>
      <p className={clsx("mt-1 font-display text-3xl font-semibold tracking-tight", valueTone)}><span ref={ref}>{text}</span><span className="text-base text-white/45">{suffix}</span></p>
      {hint && <p className="truncate text-[11px] text-white/40">{hint}</p>}
      {spark && <Sparkline data={spark} tone={tone} className="mt-2" height={30} />}
    </motion.div>
  );
}

/* ------------------------------------------------------------- 3D isometric bars */
export function Bars3D({ items, height = 200, max = 100, suffix = "%" }: { items: { label: string; value: number; sub?: string; tone?: Tone }[]; height?: number; max?: number; suffix?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className="no-scrollbar overflow-x-auto pb-1">
      <div className="mx-auto flex w-max items-end gap-2 px-1 pt-8 sm:gap-3" style={{ perspective: 900, height: height + 70 }}>
        {items.map((it, i) => {
          const h = Math.max(4, (Math.min(max, it.value) / max) * height);
          const [a, b] = TONES[it.tone ?? toneFor((it.value / max) * 100)];
          return (
            <div key={it.label} className="group flex w-[56px] flex-col items-center sm:w-[62px]">
              <div className="relative" style={{ height, width: 40, transformStyle: "preserve-3d", transform: "rotateX(14deg) rotateY(-26deg)" }}>
                {/* prism: front face, right face, top face (depth 20px) */}
                <motion.div
                  className="absolute bottom-0 left-0 w-10"
                  style={{ transformStyle: "preserve-3d" }}
                  initial={{ height: reduce ? h : 0 }}
                  whileInView={{ height: h }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.1, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="absolute inset-0 rounded-[2px]" style={{ background: `linear-gradient(180deg, ${b}, ${a})`, transform: "translateZ(10px)", boxShadow: `0 0 26px ${a}66` }} />
                  <div className="absolute inset-y-0" style={{ left: 30, width: 20, background: `linear-gradient(180deg, ${b}, ${a})`, filter: "brightness(.62)", transform: "rotateY(90deg)" }} />
                  <div className="absolute inset-x-0" style={{ top: -10, height: 20, background: b, filter: "brightness(1.3)", transform: "rotateX(90deg)" }} />
                </motion.div>
                <motion.span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-display text-sm font-semibold" initial={{ opacity: 0, bottom: 0 }} whileInView={{ opacity: 1, bottom: h + 12 }} viewport={{ once: true }} transition={{ duration: 1.1, delay: i * 0.08 }}>
                  {Math.round(it.value)}{suffix}
                </motion.span>
              </div>
              <p className="mt-3 line-clamp-2 text-center text-[11px] leading-tight text-white/70" title={it.label}>{it.label}</p>
              {it.sub && <p className="text-center text-[10px] text-white/40">{it.sub}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- contribution heatmap */
export function HeatGrid({ days, label = "tasks closed" }: { days: { date: string; count: number }[]; label?: string }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  const weeks: { date: string; count: number }[][] = [];
  days.forEach((d, i) => {
    if (i % 7 === 0) weeks.push([]);
    weeks[weeks.length - 1].push(d);
  });
  const shade = (c: number) => (c === 0 ? "rgba(255,255,255,.05)" : `rgba(34, 211, 238, ${0.2 + (c / max) * 0.8})`);
  return (
    <div>
      <div className="no-scrollbar flex gap-[3px] overflow-x-auto pb-1">
        {weeks.map((w, wi) => (
          <div key={wi} className="flex flex-col gap-[3px]">
            {w.map((d, di) => (
              <motion.span
                key={d.date}
                title={`${d.date}: ${d.count} ${label}`}
                className="block h-3 w-3 rounded-[3px] sm:h-3.5 sm:w-3.5"
                style={{ background: shade(d.count), boxShadow: d.count ? "0 0 6px rgba(34,211,238,.35)" : undefined }}
                initial={{ opacity: 0, scale: 0.4 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: (wi * 7 + di) * 0.004, duration: 0.3 }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-[10px] text-white/40">Less {[0, 0.25, 0.5, 0.75, 1].map((f) => <span key={f} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: shade(f * max) }} />)} More</div>
    </div>
  );
}

/* ------------------------------------------------------------- 3D podium */
export function Podium({ top }: { top: { name: string; score: string | number; sub: string }[] }) {
  const order = [1, 0, 2].filter((i) => top[i]);
  const heights = [120, 88, 64];
  const medals = ["#fbbf24", "#cbd5e1", "#f59e0b"];
  return (
    <div className="flex items-end justify-center gap-3 pt-4" style={{ perspective: 800 }}>
      {order.map((i) => (
        <motion.div key={top[i].name} className="flex w-[30%] max-w-[150px] flex-col items-center" initial={{ y: 30, opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.15 * (2 - i), type: "spring", stiffness: 120 }}>
          <span className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-aqua-500 text-sm font-semibold ring-4" style={{ boxShadow: `0 0 0 3px ${medals[i]}` }}>{top[i].name.split(" ").map((p) => p[0]).slice(0, 2).join("")}</span>
          <p className="mt-1.5 w-full truncate text-center text-xs font-medium">{top[i].name}</p>
          <p className="text-[10px] text-white/45">{top[i].sub}</p>
          <div className="relative mt-2 w-full" style={{ height: heights[i], transformStyle: "preserve-3d", transform: "rotateX(14deg)" }}>
            <div className="absolute inset-0 rounded-t-lg border border-white/10" style={{ background: `linear-gradient(180deg, ${medals[i]}55, rgba(99,102,241,.15))`, boxShadow: `0 -8px 30px ${medals[i]}33` }} />
            <div className="absolute inset-x-0 top-0 h-3 origin-top rounded-t-lg" style={{ background: `${medals[i]}aa`, transform: "rotateX(80deg)" }} />
            <p className="relative pt-2 text-center font-display text-2xl font-semibold" style={{ color: medals[i] }}>{i + 1}</p>
            <p className="relative text-center text-[11px] text-white/70">{top[i].score}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------- horizontal ranked bars */
export function RankBars({ rows, suffix = "%" }: { rows: { label: string; value: number; sub?: string; href?: string; pct?: number; tone?: Tone }[]; suffix?: string }) {
  return (
    <ul className="space-y-2.5">
      {rows.map((r, i) => {
        const [a, b] = TONES[r.tone ?? toneFor(r.value)];
        const width = r.pct ?? r.value;
        const inner = (
          <>
            <div className="flex items-baseline justify-between gap-2 text-sm"><span className="truncate">{r.label}</span><span className="shrink-0 tabular-nums text-white/70">{Math.round(r.value)}{suffix}{r.sub && <span className="ml-1.5 text-[11px] text-white/40">{r.sub}</span>}</span></div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/[0.06]">
              <motion.div className="h-full rounded-full" style={{ background: `linear-gradient(90deg, ${a}, ${b})`, boxShadow: `0 0 10px ${a}66` }} initial={{ width: 0 }} whileInView={{ width: `${Math.min(100, width)}%` }} viewport={{ once: true }} transition={{ duration: 1, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }} />
            </div>
          </>
        );
        return <li key={r.label + i}>{r.href ? <a href={r.href} className="block rounded-lg transition hover:bg-white/[0.03]">{inner}</a> : inner}</li>;
      })}
    </ul>
  );
}
