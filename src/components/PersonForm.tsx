"use client";

import { Eye, EyeOff, KeyRound, Save, UserPlus } from "lucide-react";
import { useActionState, useState } from "react";
import type { Employee } from "@/lib/types";

type Result = { error?: string; ok?: string } | null;
type Mgr = { id: string; name: string; title: string };

export default function PersonForm({
  action,
  person,
  managers,
  departments,
  demo,
  superAdmin,
}: {
  action: (s: Result, f: FormData) => Promise<Result>;
  person?: Employee;
  managers: Mgr[];
  departments: string[];
  demo: boolean;
  superAdmin: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const [show, setShow] = useState(false);
  const editing = Boolean(person);

  const genPassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#";
    const arr = new Uint32Array(12);
    crypto.getRandomValues(arr);
    const pw = Array.from(arr, (n) => chars[n % chars.length]).join("");
    const el = document.querySelector<HTMLInputElement>('input[name="password"]');
    if (el) el.value = pw;
    setShow(true);
  };

  return (
    <form action={formAction} className="glass space-y-6 p-6 md:p-8">
      {person && <input type="hidden" name="id" value={person.id} />}

      <fieldset className="grid gap-5 md:grid-cols-2">
        <legend className="mb-4 text-sm font-semibold text-white">Profile</legend>
        <div><label className="label">Full name *</label><input name="name" required defaultValue={person?.name} className="input" placeholder="e.g. Ananya Rao" /></div>
        <div><label className="label">Job title</label><input name="title" defaultValue={person?.title} className="input" placeholder="e.g. Content Strategist" /></div>
        <div>
          <label className="label">Department</label>
          <select name="department" required defaultValue={person?.department ?? ""} className="input">
            <option value="" disabled>Choose a department</option>
            {departments.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <p className="mt-1 text-[11px] text-white/35">Missing one? Create it under Team → Departments.</p>
        </div>
        <div>
          <label className="label">Reports to (manager)</label>
          <select name="manager_id" defaultValue={person?.manager_id ?? ""} className="input">
            <option value="">— No manager (top level) —</option>
            {managers.filter((m) => m.id !== person?.id).map((m) => <option key={m.id} value={m.id}>{m.name} · {m.title}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Access level *</label>
          <select name="role" defaultValue={person?.role ?? "member"} className="input">
            <option value="member">Task Assignee: own tasks</option>
            <option value="lead">Team Lead: assigns to their team</option>
            <option value="head">Department Head: assigns to their department</option>
            <option value="core">Core Team: assigns to their reporting line</option>
            {(superAdmin || person?.role === "super_admin") && <option value="super_admin">Super Admin: CEO's Office, sees and approves everything</option>}
          </select>
        </div>
        <div><label className="label">City</label><input name="city" defaultValue={person?.city} className="input" placeholder="e.g. Bhopal" /></div>
      </fieldset>

      <fieldset className="grid gap-5 md:grid-cols-2">
        <legend className="mb-4 text-sm font-semibold text-white">Login details</legend>
        <div><label className="label">Email *</label><input name="email" type="email" required defaultValue={person?.email} className="input" placeholder="name@company.com" /></div>
        <div><label className="label">Username (optional)</label><input name="username" defaultValue={person?.username ?? ""} className="input" placeholder="e.g. ananya" /></div>
        <div className="md:col-span-2">
          <label className="label">{editing ? "Set a new password (leave empty to keep the current one)" : "Password *"}</label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input name="password" type={show ? "text" : "password"} minLength={8} required={!editing && !demo} autoComplete="new-password" className="input pr-10" placeholder="At least 8 characters" />
              <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-2.5 text-white/40 hover:text-white">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
            </div>
            <button type="button" onClick={genPassword} className="btn-ghost whitespace-nowrap"><KeyRound size={15} /> Generate</button>
          </div>
          <p className="mt-2 text-xs text-white/45">Share the username (or email) and this password with the person privately. They can change it later under My account.</p>
        </div>
      </fieldset>

      <fieldset className="grid gap-5 md:grid-cols-2">
        <legend className="mb-4 text-sm font-semibold text-white">Notifications</legend>
        <div><label className="label">WhatsApp number</label><input name="whatsapp" defaultValue={person?.whatsapp ?? ""} className="input" placeholder="+919876543210" /></div>
        <div><label className="label">Telegram chat ID (optional)</label><input name="telegram_chat_id" defaultValue={person?.telegram_chat_id ?? ""} inputMode="numeric" className="input" placeholder="Filled automatically when they /start the bot" /></div>
      </fieldset>

      {(superAdmin || person?.tech_admin) && (
        <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
          <input type="checkbox" name="tech_admin" defaultChecked={person?.tech_admin} className="h-4 w-4 accent-brand-500" />
          <span><b>Technical admin</b><span className="block text-xs text-white/45">Can manage people and maintain the platform, without business approval authority (e.g. IT Head).</span></span>
        </label>
      )}

      {editing && (
        <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
          <input type="checkbox" name="active" defaultChecked={person?.active !== false} className="h-4 w-4 accent-brand-500" />
          <span><b>Active</b><span className="block text-xs text-white/45">Untick when someone leaves. They can no longer sign in, and their history stays for reports.</span></span>
        </label>
      )}

      {demo && <p className="rounded-xl border border-amber-400/20 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">Demo mode: the person is added for this session only, and passwords aren't checked until the database is connected.</p>}
      {state?.error && <p className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{state.error}</p>}
      {state?.ok && <p className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">{state.ok}</p>}

      <div className="flex justify-end">
        <button disabled={pending} className="btn-primary px-6 py-3">{editing ? <Save size={16} /> : <UserPlus size={16} />} {pending ? "Saving…" : editing ? "Save changes" : "Create account"}</button>
      </div>
    </form>
  );
}
