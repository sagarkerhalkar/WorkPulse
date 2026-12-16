"use client";

import { motion } from "framer-motion";
import { ArrowRight, BellRing, CheckCircle2, ClipboardCheck, NotebookPen, ShieldCheck } from "lucide-react";
import Link from "next/link";
import WorkflowStage from "./WorkflowStage";

const POINTS = [
  { icon: ClipboardCheck, title: "Every decision becomes a task", text: "One owner, a deadline and milestones." },
  { icon: BellRing, title: "No manual follow-ups", text: "WhatsApp + email reminders and escalations." },
  { icon: ShieldCheck, title: "Approval, not self-closing", text: "Submit with evidence; the reviewer closes." },
  { icon: NotebookPen, title: "Meetings that execute", text: "Minutes and action items in one place." },
];

/** One-screen landing (no long scroll). */
export default function Landing() {
  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-40 h-[560px] w-[560px] rounded-full bg-brand-600/25 blur-[140px]" />
        <div className="absolute right-[-200px] top-[30%] h-[520px] w-[520px] rounded-full bg-aqua-500/15 blur-[140px]" />
        <div className="absolute inset-0 grid-bg" />
      </div>

      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-4 md:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-aqua-500 shadow-glow"><CheckCircle2 size={18} /></span>
          <span className="leading-tight"><span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">Next Toppers</span><span className="block font-display text-[15px] font-semibold">Command Centre</span></span>
        </Link>
        <Link href="/login" className="btn-primary">Sign in <ArrowRight size={16} /></Link>
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-6 px-5 pb-6 md:px-8 lg:grid-cols-[1fr_1.05fr]">
        <div>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> CEO&apos;s Office · Task management & accountability
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl xl:text-6xl">
            Decisions in the meeting.<br /><span className="text-gradient">Delivery on the dashboard.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }} className="mt-4 max-w-xl text-base text-white/60 md:text-lg">
            Every task is traceable, time-bound and owned by one person. Reminders and escalations go out automatically, so the CEO&apos;s Office monitors exceptions instead of chasing updates.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 }} className="mt-6 flex flex-wrap gap-3">
            <Link href="/login" className="btn-primary px-6 py-3 text-base">Open the Command Centre <ArrowRight size={18} /></Link>
          </motion.div>
          <div className="mt-7 grid grid-cols-2 gap-2.5">
            {POINTS.map((p, i) => (
              <motion.div key={p.title} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.08 }} className="glass flex gap-3 p-3">
                <p.icon size={18} className="mt-0.5 shrink-0 text-brand-200" />
                <div className="min-w-0"><p className="text-sm font-medium leading-snug">{p.title}</p><p className="mt-0.5 hidden text-xs text-white/50 sm:block">{p.text}</p></div>
              </motion.div>
            ))}
          </div>
        </div>
        <div className="relative mx-auto hidden w-full max-w-[640px] md:block">
          <div aria-hidden className="absolute inset-[15%] rounded-full bg-brand-500/25 blur-[100px]" />
          <WorkflowStage compact />
        </div>
      </main>
      <footer className="pb-4 text-center text-xs text-white/30">© {new Date().getFullYear()} Next Toppers · Internal platform</footer>
    </div>
  );
}
