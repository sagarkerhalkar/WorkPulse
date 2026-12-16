"use client";

import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import WorkflowStage from "@/components/WorkflowStage";
import { Avatar } from "@/components/ui";
import { signIn } from "./actions";

type DemoUser = { id: string; name: string; title: string; role: string };

export default function LoginForm({ demo, demoUsers, next }: { demo: boolean; demoUsers: DemoUser[]; next: string }) {
  const [state, action, pending] = useActionState(signIn, null as { error?: string } | null);
  const [pick, setPick] = useState(demoUsers[0]?.id);

  return (
    <div className="relative grid min-h-[100dvh] lg:grid-cols-2">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 top-0 h-[600px] w-[600px] rounded-full bg-brand-600/25 blur-[140px]" />
        <div className="absolute inset-0 grid-bg" />
      </div>

      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/5 p-12 lg:flex">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-aqua-500"><CheckCircle2 size={18} /></span>
          <span className="font-display text-lg font-semibold">Next Toppers Command Centre</span>
        </Link>
        <div className="mx-auto w-full max-w-xl"><WorkflowStage compact /></div>
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight">Welcome back.</h2>
          <p className="mt-2 max-w-md text-white/55">See what your team finished today, what is pending and what needs your attention.</p>
        </div>
      </div>

      <div className="flex items-center justify-center p-6">
        <motion.form action={action} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="glass w-full max-w-md p-8">
          <input type="hidden" name="next" value={next} />
          <h1 className="font-display text-2xl font-semibold">Sign in</h1>
          <p className="mt-1 text-sm text-white/45">Next Toppers Command Centre</p>

          {demo ? (
            <>
              <p className="mt-2 text-sm text-white/55">
                Demo mode: no database is connected yet, so choose who to sign in as. Connect Supabase (see README) to use real accounts.
              </p>
              <input type="hidden" name="demoUser" value={pick} />
              <div className="mt-5 max-h-[44dvh] space-y-1.5 overflow-y-auto pr-1">
                {demoUsers.map((u) => (
                  <button type="button" key={u.id} onClick={() => setPick(u.id)} className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${pick === u.id ? "border-brand-400/60 bg-brand-500/15" : "border-white/5 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
                    <Avatar name={u.name} size={34} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{u.name}</span>
                      <span className="block truncate text-xs text-white/45">{u.title}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-white/60">{u.role}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="mt-6 space-y-4">
              <div>
                <label className="label">Username or email</label>
                <div className="relative"><Mail size={16} className="absolute left-3.5 top-3 text-white/35" /><input name="login" required autoComplete="username" className="input pl-10" placeholder="e.g. ananya or you@company.com" /></div>
              </div>
              <div>
                <label className="label">Password</label>
                <div className="relative"><Lock size={16} className="absolute left-3.5 top-3 text-white/35" /><input name="password" type="password" required autoComplete="current-password" className="input pl-10" placeholder="••••••••" /></div>
              </div>
              <p className="text-xs text-white/40">Forgot your password? Ask your admin to set a new one for you.</p>
            </div>
          )}

          {state?.error && <p className="mt-4 text-sm text-rose-300">{state.error}</p>}
          <button disabled={pending} className="btn-primary mt-6 w-full py-3">
            {pending ? "Signing in…" : "Continue"} <ArrowRight size={16} />
          </button>
        </motion.form>
      </div>
    </div>
  );
}
