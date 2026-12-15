"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, BarChart3, Bell, CalendarClock, CheckCircle2, Globe2, Image as ImageIcon, Mail, MessageCircle, Send, ShieldCheck, Star, Users } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { IMAGES } from "@/lib/config";
import Globe, { OFFICES } from "./Globe";
import { AnimatedNumber, Reveal, TiltCard } from "./ui";

const FEATURES = [
  { icon: Users, title: "Assign in seconds", text: "Leaders give work to anyone in their team with a deadline and priority. The person is alerted instantly." },
  { icon: CalendarClock, title: "Live timeline", text: "Every change is recorded: when it moved, from which status and who moved it. Nothing gets lost." },
  { icon: ImageIcon, title: "Proof of work", text: "Completed work comes with a link, photo or video, so leaders see results instead of updates." },
  { icon: Star, title: "Quality review", text: "Rate finished work out of five or send it back for rework, with comments the team can learn from." },
  { icon: Bell, title: "Automatic follow-ups", text: "Morning to-do lists, evening digests, overdue alerts and a Monday report, sent without anyone chasing." },
  { icon: BarChart3, title: "Performance analytics", text: "Daily to yearly views by person and department: completion, on-time delivery and quality." },
];

const CHANNELS = [
  { icon: Mail, name: "Email", color: "from-brand-500 to-indigo-400" },
  { icon: MessageCircle, name: "WhatsApp", color: "from-emerald-500 to-green-400" },
  { icon: Send, name: "Telegram", color: "from-sky-500 to-aqua-400" },
];

function Img({ src, alt, className }: { src: string; alt: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" className={`text-[0px] ${className ?? ""}`} onError={(e) => (e.currentTarget.style.opacity = "0")} />;
}

export default function Landing() {
  const preview = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: preview, offset: ["start end", "center center"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [28, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.88, 1]);

  return (
    <div className="relative overflow-x-hidden">
      {/* ambient background */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -left-40 -top-40 h-[620px] w-[620px] rounded-full bg-brand-600/25 blur-[140px]" />
        <div className="absolute right-[-200px] top-[30%] h-[560px] w-[560px] rounded-full bg-aqua-500/15 blur-[140px]" />
        <div className="absolute inset-0 grid-bg" />
      </div>

      {/* nav */}
      <header className="sticky top-0 z-40 border-b border-white/5 bg-ink-950/60 backdrop-blur-xl">
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-aqua-500 shadow-glow">
              <CheckCircle2 className="h-4.5 w-4.5 text-white" size={18} />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">WorkPulse</span>
            <span className="hidden rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-white/50 sm:inline">by Next Toppers</span>
          </Link>
          <div className="hidden items-center gap-8 text-sm text-white/60 md:flex">
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#flow" className="hover:text-white">How it works</a>
            <a href="#global" className="hover:text-white">Global teams</a>
          </div>
          <Link href="/login" className="btn-primary">
            Sign in <ArrowRight size={16} />
          </Link>
        </nav>
      </header>

      {/* hero */}
      <section className="relative mx-auto grid max-w-7xl items-center gap-10 px-6 pb-10 pt-14 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
        <div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> Work tracking for leadership teams
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-5xl font-semibold leading-[1.02] tracking-tight md:text-7xl"
          >
            Every task. <br />
            Every team. <br />
            <span className="text-gradient">Always on track.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1 }} className="mt-6 max-w-xl text-lg leading-relaxed text-white/60">
            WorkPulse lets the CEO, directors and department heads assign work, follow it to completion and review its quality, while email, WhatsApp and Telegram reminders go out to the team automatically.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2 }} className="mt-9 flex flex-wrap gap-3">
            <Link href="/login" className="btn-primary px-6 py-3 text-base">
              Open the dashboard <ArrowRight size={18} />
            </Link>
            <a href="#flow" className="btn-ghost px-6 py-3 text-base">See how it works</a>
          </motion.div>
          <div className="mt-10 flex items-center gap-4">
            {CHANNELS.map((c, i) => (
              <motion.div key={c.name} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.35 + i * 0.1 }} className="flex items-center gap-2 text-sm text-white/60">
                <span className={`grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br ${c.color}`}>
                  <c.icon size={17} className="text-white" />
                </span>
                {c.name}
              </motion.div>
            ))}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[600px]">
          <div aria-hidden className="absolute inset-[12%] rounded-full bg-brand-500/30 blur-[90px]" />
          <Globe />
          {/* floating notification cards */}
          <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.8 }} className="absolute right-0 top-[14%] animate-float">
            <div className="glass-strong flex items-center gap-3 px-4 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-500/20"><CheckCircle2 size={18} className="text-emerald-300" /></span>
              <div><p className="text-sm font-medium">Campaign creatives</p><p className="text-xs text-white/50">Completed · proof attached</p></div>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.05 }} className="absolute bottom-[18%] left-0 animate-float [animation-delay:1.5s]">
            <div className="glass-strong flex items-center gap-3 px-4 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-500/20"><MessageCircle size={18} className="text-emerald-300" /></span>
              <div><p className="text-sm font-medium">WhatsApp reminder sent</p><p className="text-xs text-white/50">3 tasks due today</p></div>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 }} className="absolute bottom-[2%] right-[8%] animate-float [animation-delay:3s]">
            <div className="glass-strong flex items-center gap-3 px-4 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-rose-500/20"><Bell size={18} className="text-rose-300" /></span>
              <div><p className="text-sm font-medium">Overdue alert</p><p className="text-xs text-white/50">Sent to owner and manager</p></div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* stats */}
      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="glass grid grid-cols-2 divide-white/5 md:grid-cols-4 md:divide-x">
          {[
            { v: 3, s: "", l: "Delivery channels" },
            { v: 4, s: "", l: "Automatic reports" },
            { v: 100, s: "%", l: "Audit trail on every task" },
            { v: OFFICES.length, s: "+", l: "Cities on the team map" },
          ].map((x) => (
            <div key={x.l} className="p-6 text-center md:p-8">
              <div className="font-display text-4xl font-semibold text-gradient md:text-5xl"><AnimatedNumber value={x.v} suffix={x.s} /></div>
              <div className="mt-2 text-sm text-white/50">{x.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 3D product preview */}
      <section ref={preview} className="mx-auto max-w-6xl px-6 py-16" style={{ perspective: 1400 }}>
        <motion.div style={{ rotateX, scale, transformOrigin: "center top" }} className="glass relative overflow-hidden p-2 shadow-glow">
          <div className="flex items-center gap-2 border-b border-white/5 px-4 py-3">
            <span className="h-3 w-3 rounded-full bg-rose-400/70" /><span className="h-3 w-3 rounded-full bg-amber-400/70" /><span className="h-3 w-3 rounded-full bg-emerald-400/70" />
            <span className="ml-4 rounded-md bg-white/5 px-3 py-1 text-xs text-white/40">workpulse.nexttoppers.com/dashboard</span>
          </div>
          <div className="grid gap-3 p-4 md:grid-cols-4">
            {[
              ["Completion", "86%", "from-brand-500/30"],
              ["On time", "79%", "from-aqua-500/30"],
              ["Overdue", "7", "from-rose-500/30"],
              ["Quality", "4.3/5", "from-amber-500/30"],
            ].map(([k, v, c]) => (
              <div key={k} className={`rounded-xl border border-white/5 bg-gradient-to-br ${c} to-transparent p-4`}>
                <p className="text-xs text-white/50">{k}</p>
                <p className="mt-1 font-display text-2xl font-semibold">{v}</p>
              </div>
            ))}
            <div className="relative overflow-hidden rounded-xl border border-white/5 md:col-span-3">
              <svg viewBox="0 0 600 200" preserveAspectRatio="none" className="h-48 w-full">
                <defs>
                  <linearGradient id="lg" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#6366f1" stopOpacity=".55" /><stop offset="100%" stopColor="#6366f1" stopOpacity="0" /></linearGradient>
                </defs>
                <motion.path initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 2 }} d="M0 160 C60 140 90 150 140 120 S240 70 300 90 S420 40 480 55 S560 30 600 20" fill="none" stroke="#818cf8" strokeWidth="3" />
                <path d="M0 160 C60 140 90 150 140 120 S240 70 300 90 S420 40 480 55 S560 30 600 20 L600 200 L0 200Z" fill="url(#lg)" />
              </svg>
            </div>
            <div className="space-y-2 rounded-xl border border-white/5 p-3">
              {["Studio calibration", "Board exam reels", "Server patching", "Mock test analysis"].map((t, i) => (
                <div key={t} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-xs">
                  <span className="truncate">{t}</span>
                  <span className={i === 2 ? "text-rose-300" : i === 0 ? "text-emerald-300" : "text-brand-200"}>{i === 2 ? "Overdue" : i === 0 ? "Done" : "Working"}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </section>

      {/* features */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-20">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-aqua-300">Built around how leaders work</p>
          <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">From assignment to appraisal, in one place</h2>
        </Reveal>
        <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.06}>
              <TiltCard className="p-7">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-brand-500/30 to-aqua-500/20 ring-1 ring-white/10">
                  <f.icon size={22} className="text-brand-200" />
                </span>
                <h3 className="mt-6 text-xl font-semibold">{f.title}</h3>
                <p className="mt-2 leading-relaxed text-white/55">{f.text}</p>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* flow with imagery */}
      <section id="flow" className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 lg:grid-cols-2">
        <Reveal className="relative">
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-brand-600/40 to-aqua-500/20 shadow-glow">
            <Img src={IMAGES.hero} alt="A team working together around a table" className="aspect-[4/3] w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent" />
          </div>
          <div className="glass-strong absolute -bottom-8 -right-4 w-64 p-4 md:-right-10">
            <p className="text-xs text-white/50">Today&apos;s digest · 7:00 PM</p>
            <div className="mt-3 flex items-end gap-1.5">
              {[40, 65, 50, 80, 72, 92, 60].map((h, i) => (
                <motion.span key={i} initial={{ height: 0 }} whileInView={{ height: h }} transition={{ delay: i * 0.07, duration: 0.6 }} className="w-full rounded-t bg-gradient-to-t from-brand-500 to-aqua-400" />
              ))}
            </div>
          </div>
        </Reveal>
        <div>
          <Reveal>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-aqua-300">How it works</p>
            <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight">Five steps. Zero chasing.</h2>
          </Reveal>
          <ol className="mt-10 space-y-6">
            {[
              ["Assign", "A leader creates the task, sets the owner, priority and deadline."],
              ["Notify", "The owner gets it instantly on email, WhatsApp and Telegram."],
              ["Track", "Status moves from not started to working to completed, with a timestamp at every step."],
              ["Prove and review", "Work is submitted with proof, then rated or sent back for rework."],
              ["Report", "Daily digests, overdue alerts and a weekly report keep everyone aligned."],
            ].map(([t, d], i) => (
              <Reveal key={t} delay={i * 0.08}>
                <li className="flex gap-5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-brand-400/40 bg-brand-500/10 font-display text-sm font-semibold text-brand-200">{i + 1}</span>
                  <div><p className="font-semibold">{t}</p><p className="mt-1 text-white/55">{d}</p></div>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* global */}
      <section id="global" className="mx-auto max-w-7xl px-6 py-20">
        <div className="glass relative overflow-hidden p-8 md:p-14">
          <div aria-hidden className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-aqua-500/20 blur-[100px]" />
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <Reveal>
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-aqua-500/15"><Globe2 className="text-aqua-300" /></span>
              <h2 className="mt-6 font-display text-4xl font-semibold tracking-tight">One standard of accountability, wherever the team sits</h2>
              <p className="mt-4 text-lg text-white/55">Studios in Bhopal, faculty across India and partners abroad all work from the same tasks, the same deadlines and the same reports, with every time shown in your local time zone.</p>
              <div className="mt-8 flex flex-wrap gap-2">
                {OFFICES.map((o) => (
                  <span key={o.name} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">{o.name}</span>
                ))}
              </div>
            </Reveal>
            <Reveal delay={0.1} className="grid grid-cols-2 gap-4">
              {[IMAGES.strategy, IMAGES.team, IMAGES.meeting, IMAGES.hero].map((src, i) => (
                <div key={i} className={`overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-brand-600/30 to-aqua-500/20 ${i % 2 ? "translate-y-8" : ""}`}>
                  <Img src={src} alt="Team at work" className="aspect-[4/5] w-full object-cover transition duration-700 hover:scale-105" />
                </div>
              ))}
            </Reveal>
          </div>
        </div>
      </section>

      {/* cta */}
      <section className="mx-auto max-w-5xl px-6 py-24 text-center">
        <Reveal>
          <ShieldCheck className="mx-auto text-brand-300" size={36} />
          <h2 className="mt-6 font-display text-4xl font-semibold tracking-tight md:text-6xl">Run the organisation <span className="text-gradient">on facts, not follow-ups.</span></h2>
          <Link href="/login" className="btn-primary mt-10 px-8 py-3.5 text-base">Get started <ArrowRight size={18} /></Link>
        </Reveal>
      </section>

      <footer className="border-t border-white/5 py-8 text-center text-sm text-white/40">© {new Date().getFullYear()} Next Toppers · WorkPulse</footer>
    </div>
  );
}
