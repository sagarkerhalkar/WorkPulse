"use client";

import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { Check, Mail, MessageCircle, Send } from "lucide-react";
import { useEffect, useState } from "react";

/**
 * 3D isometric "live board": task blocks travel Assigned -> Working -> Done
 * on glowing lanes, and every move fires an alert to Email / WhatsApp / Telegram.
 * Pure CSS 3D + Framer Motion (no WebGL), so it is light and works on every device.
 */

const CARDS = [
  { t: "Board exam reels", who: "AR", c: "from-fuchsia-500 to-brand-500" },
  { t: "Server patching", who: "RJ", c: "from-sky-400 to-indigo-500" },
  { t: "Mock test analysis", who: "VB", c: "from-amber-400 to-rose-500" },
  { t: "Studio calibration", who: "MI", c: "from-emerald-400 to-aqua-500" },
  { t: "Investor update", who: "RK", c: "from-brand-500 to-aqua-500" },
  { t: "Hiring plan", who: "PD", c: "from-rose-400 to-fuchsia-500" },
];
const LANES = [
  { name: "Assigned", glow: "rgba(129,140,248,.55)", line: "from-brand-400/0 via-brand-400/70 to-brand-400/0" },
  { name: "Working", glow: "rgba(34,211,238,.5)", line: "from-aqua-400/0 via-aqua-400/70 to-aqua-400/0" },
  { name: "Done", glow: "rgba(52,211,153,.55)", line: "from-emerald-400/0 via-emerald-400/70 to-emerald-400/0" },
];
const CHANNELS = [
  { icon: Mail, name: "Email", c: "from-brand-500 to-indigo-400" },
  { icon: MessageCircle, name: "WhatsApp", c: "from-emerald-500 to-green-400" },
  { icon: Send, name: "Telegram", c: "from-sky-500 to-aqua-400" },
];
const LANE_W = 150;
const SLOT_H = 112;
const POSITIONS = 9; // 3 lanes x 3 slots; 6 cards always occupy distinct positions

export default function WorkflowStage({ compact = false }: { compact?: boolean }) {
  const [tick, setTick] = useState(0);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotX = useSpring(useTransform(my, [-1, 1], [62, 48]), { stiffness: 80, damping: 18 });
  const rotZ = useSpring(useTransform(mx, [-1, 1], [-30, -48]), { stiffness: 80, damping: 18 });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setTick((t) => t + 1), 1500);
    return () => clearInterval(id);
  }, []);

  const placed = CARDS.map((card, i) => {
    const raw = i + (i >= 3 ? 1 : 0) + (i >= 5 ? 1 : 0) + tick; // spread the 6 cards over 9 slots
    const p = raw % POSITIONS;
    return { ...card, i, lane: Math.floor(p / 3), slot: p % 3, cycle: Math.floor(raw / POSITIONS) };
  });
  const pingChannel = tick % 3;

  return (
    <div
      className={`relative w-full select-none ${compact ? "h-[440px]" : "h-[560px]"}`}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
        my.set(((e.clientY - r.top) / r.height) * 2 - 1);
      }}
      onMouseLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      aria-label="Animated 3D board showing tasks moving from assigned to working to done"
      role="img"
    >
      {/* floating channel badges (2D, above the 3D board) */}
      <div className="absolute inset-x-0 top-2 z-20 flex justify-center gap-4">
        {CHANNELS.map((ch, i) => (
          <motion.div key={ch.name} animate={{ y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity, delay: i * 0.6, ease: "easeInOut" }} className="relative">
            <AnimatePresence>
              {pingChannel === i && (
                <motion.span key={tick} initial={{ scale: 0.8, opacity: 0.8 }} animate={{ scale: 2.2, opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 1.2 }} className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${ch.c}`} />
              )}
            </AnimatePresence>
            <div className="glass-strong relative flex items-center gap-2 px-3 py-2">
              <span className={`grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br ${ch.c}`}><ch.icon size={14} className="text-white" /></span>
              <span className="text-xs font-medium text-white/80">{ch.name}</span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* 3D stage */}
      <div className="absolute inset-0 grid place-items-center" style={{ perspective: 1600 }}>
        <motion.div style={{ rotateX: rotX, rotateZ: rotZ, transformStyle: "preserve-3d", width: LANE_W * 3 + 40, height: SLOT_H * 3 + 60 }} className={`relative ${compact ? "scale-[.8]" : ""} mt-16`}>
          {/* floor */}
          <div className="absolute -inset-10 rounded-[36px] border border-white/10 bg-ink-800/60" style={{ transform: "translateZ(-2px)", boxShadow: "0 0 120px rgba(99,102,241,.35), inset 0 0 60px rgba(99,102,241,.15)" }}>
            <div className="absolute inset-0 rounded-[36px] grid-bg opacity-70" />
          </div>
          {/* lanes */}
          {LANES.map((l, li) => (
            <div key={l.name} className="absolute top-0 rounded-2xl border border-white/10 bg-white/[0.03]" style={{ left: li * (LANE_W + 20), width: LANE_W, height: "100%", boxShadow: `inset 0 0 40px ${l.glow.replace(/[\d.]+\)$/, ".12)")}` }}>
              <div className={`absolute inset-y-6 left-1/2 w-px -translate-x-1/2 bg-gradient-to-b ${l.line}`} />
              <p className="absolute -bottom-9 left-0 right-0 text-center text-xs font-semibold uppercase tracking-[0.2em] text-white/60">{l.name}</p>
            </div>
          ))}
          {/* moving task blocks */}
          <AnimatePresence>
            {placed.map((c) => {
              const done = c.lane === 2;
              return (
                <motion.div
                  key={`${c.i}-${c.cycle}`}
                  initial={{ opacity: 0, z: 140 }}
                  animate={{ opacity: 1, x: c.lane * (LANE_W + 20) + 10, y: 20 + c.slot * SLOT_H, z: done ? 34 : 22 }}
                  exit={{ opacity: 0, z: 160, transition: { duration: 0.5 } }}
                  transition={{ type: "spring", stiffness: 70, damping: 16 }}
                  className="absolute left-0 top-0"
                  style={{ width: LANE_W - 20, height: 78, transformStyle: "preserve-3d" }}
                >
                  {/* shadow on the floor */}
                  <div className="absolute inset-1 rounded-xl bg-black/50 blur-md" style={{ transform: "translateZ(-22px)" }} />
                  {/* block thickness */}
                  {[6, 12, 18].map((d) => (
                    <div key={d} className="absolute inset-0 rounded-xl border border-white/5 bg-ink-700/90" style={{ transform: `translateZ(-${d}px)` }} />
                  ))}
                  {/* top face */}
                  <div className={`absolute inset-0 overflow-hidden rounded-xl border p-2.5 ${done ? "border-emerald-400/50 bg-emerald-500/15" : "border-white/15 bg-ink-800/95"}`} style={{ boxShadow: `0 0 30px ${LANES[c.lane].glow}` }}>
                    <div className="flex items-center gap-1.5">
                      <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full bg-gradient-to-br text-[8px] font-bold text-white ${c.c}`}>{c.who}</span>
                      <span className="truncate text-[11px] font-semibold text-white">{c.t}</span>
                    </div>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                      <motion.div className={`h-full rounded-full ${done ? "bg-emerald-400" : "bg-gradient-to-r from-brand-400 to-aqua-400"}`} animate={{ width: `${[18, 62, 100][c.lane]}%` }} transition={{ duration: 0.8 }} />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[9px] text-white/50">
                      <span>{["Due Fri", "Working · 3h", "Proof attached"][c.lane]}</span>
                      {done && <span className="grid h-4 w-4 place-items-center rounded-full bg-emerald-400 text-ink-950"><Check size={10} strokeWidth={3} /></span>}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
