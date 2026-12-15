"use client";

import { motion } from "framer-motion";
import { Check, Send } from "lucide-react";
import { useActionState, useMemo, useState } from "react";
import { Avatar } from "@/components/ui";
import { createTaskAction } from "../actions";

type P = { id: string; name: string; title: string; department: string };

function defaultDeadline() {
  const d = new Date(Date.now() + 2 * 86_400_000);
  d.setHours(18, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function NewTaskForm({ people }: { people: P[] }) {
  const [state, action, pending] = useActionState(createTaskAction, null);
  const [picked, setPicked] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const shown = useMemo(() => people.filter((p) => `${p.name} ${p.department} ${p.title}`.toLowerCase().includes(q.toLowerCase())), [people, q]);
  const toggle = (id: string) => setPicked((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <motion.form action={action} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass space-y-6 p-6 md:p-8">
      <div>
        <label className="label">Task title</label>
        <input name="title" required maxLength={140} className="input text-base" placeholder="e.g. Final board-exam campaign creatives" />
      </div>
      <div>
        <label className="label">Details and expectations</label>
        <textarea name="description" rows={4} className="input" placeholder="What does done look like? Any links, references or instructions." />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label className="label">Deadline (IST)</label>
          <input name="deadline" type="datetime-local" required defaultValue={defaultDeadline()} className="input" />
        </div>
        <div>
          <label className="label">Priority</label>
          <select name="priority" defaultValue="medium" className="input">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="label mb-0">Assign to {picked.length > 0 && <span className="text-brand-200">· {picked.length} selected</span>}</label>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people" className="input w-48 py-1.5 text-xs" />
        </div>
        {picked.map((id) => <input key={id} type="hidden" name="assigned_to" value={id} />)}
        <div className="grid max-h-80 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
          {shown.map((p) => {
            const on = picked.includes(p.id);
            return (
              <button type="button" key={p.id} onClick={() => toggle(p.id)} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${on ? "border-brand-400/60 bg-brand-500/15" : "border-white/5 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
                <Avatar name={p.name} size={32} />
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{p.name}</span><span className="block truncate text-xs text-white/45">{p.title} · {p.department}</span></span>
                <span className={`grid h-5 w-5 place-items-center rounded-md border ${on ? "border-brand-400 bg-brand-500" : "border-white/20"}`}>{on && <Check size={13} />}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-white/40">Pick several people to give each of them their own copy of the task.</p>
      </div>

      {state?.error && <p className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{state.error}</p>}
      <div className="flex justify-end">
        <button disabled={pending} className="btn-primary px-6 py-3"><Send size={16} /> {pending ? "Assigning…" : "Assign and notify"}</button>
      </div>
    </motion.form>
  );
}
