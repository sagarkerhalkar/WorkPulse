"use client";

import { Check, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { addSubtaskAction, toggleSubtaskAction } from "../actions";

type Item = { id: string; title: string; deadline: string | null; late: boolean; done: boolean; completed: string | null };

export default function Milestones({ taskId, items, canTick, canAdd }: { taskId: string; items: Item[]; canTick: boolean; canAdd: boolean }) {
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  return (
    <div>
      {items.length ? (
        <ul className="divide-y divide-white/5 rounded-xl border border-white/5">
          {items.map((s) => (
            <li key={s.id} className="flex items-center gap-3 px-3 py-2.5">
              <button
                type="button"
                disabled={!canTick || busy}
                onClick={() => start(async () => { const r = await toggleSubtaskAction(taskId, s.id, !s.done); setMsg(r?.error ?? null); })}
                aria-label={s.done ? `Mark "${s.title}" not done` : `Mark "${s.title}" done`}
                className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border transition ${s.done ? "border-emerald-400 bg-emerald-400 text-ink-950" : "border-white/30"} ${canTick ? "hover:border-brand-300" : "cursor-default"}`}
              >
                {s.done && <Check size={12} strokeWidth={3} />}
              </button>
              <span className={`min-w-0 flex-1 text-sm ${s.done ? "text-white/45 line-through" : ""}`}>{s.title}{s.completed && <span className="block text-[11px] text-white/35 no-underline">Done {s.completed}</span>}</span>
              {s.deadline && <span className={`shrink-0 text-xs tabular-nums ${s.late ? "text-rose-300" : "text-white/45"}`}>{s.deadline}</span>}
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-white/40">No milestones.</p>}
      {canAdd && (adding ? (
        <div className="mt-2 flex flex-wrap gap-2">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New milestone" className="input min-w-0 flex-1 basis-48 py-2" aria-label="Milestone" />
          <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} className="input w-auto py-2" aria-label="Milestone deadline" />
          <button disabled={busy} onClick={() => start(async () => { const r = await addSubtaskAction(taskId, title, date); setMsg(r?.error ?? null); if (!r?.error) { setTitle(""); setDate(""); setAdding(false); } })} className="btn-ghost py-2">Add</button>
        </div>
      ) : (
        <button onClick={() => setAdding(true)} className="mt-2 inline-flex items-center gap-1 text-sm text-brand-200 hover:text-white"><Plus size={14} /> Add milestone</button>
      ))}
      {msg && <p className="mt-2 text-sm text-rose-300">{msg}</p>}
    </div>
  );
}
