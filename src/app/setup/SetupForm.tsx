"use client";

import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import { useActionState } from "react";
import { setupAdminAction } from "./actions";

export default function SetupForm() {
  const [state, action, pending] = useActionState(setupAdminAction, null);
  return (
    <div className="relative grid min-h-screen place-items-center p-6">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10"><div className="absolute left-1/4 top-0 h-[500px] w-[600px] rounded-full bg-brand-600/25 blur-[140px]" /><div className="absolute inset-0 grid-bg" /></div>
      <motion.form action={action} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass w-full max-w-lg space-y-4 p-8">
        <ShieldCheck className="text-brand-300" />
        <h1 className="font-display text-2xl font-semibold">Welcome to the Next Toppers Command Centre</h1>
        <p className="text-sm text-white/55">Create the first Super Admin (the CEO or CEO's Office). This screen appears only once. After this, the admin adds everyone else from the Team page.</p>
        <div className="grid gap-4 md:grid-cols-2">
          <div><label className="label">Full name *</label><input name="name" required className="input" /></div>
          <div><label className="label">Job title</label><input name="title" className="input" placeholder="CEO & Co-founder" /></div>
          <div><label className="label">Email *</label><input name="email" type="email" required className="input" /></div>
          <div><label className="label">Username</label><input name="username" className="input" placeholder="e.g. ceo" /></div>
          <div><label className="label">Password *</label><input name="password" type="password" minLength={8} required autoComplete="new-password" className="input" /></div>
          <div><label className="label">Confirm password *</label><input name="confirm" type="password" minLength={8} required autoComplete="new-password" className="input" /></div>
          <div className="md:col-span-2"><label className="label">City</label><input name="city" className="input" placeholder="Bhopal" /></div>
        </div>
        {state?.error && <p className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{state.error}</p>}
        <button disabled={pending} className="btn-primary w-full py-3">{pending ? "Creating…" : "Create admin and continue"}</button>
      </motion.form>
    </div>
  );
}
