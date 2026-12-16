"use client";

import { Building2, Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState, useTransition } from "react";
import { Avatar, Progress } from "@/components/ui";
import { createDepartmentAction, deleteDepartmentAction, updateDepartmentAction } from "./actions";

type Dept = { id: string; name: string; head_id: string | null; head: string | null; people: number; open: number; overdue: number; completion: number; onTime: number };
type P = { id: string; name: string };

export default function Departments({ depts, people, canEdit }: { depts: Dept[]; people: P[]; canEdit: boolean }) {
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ error?: string; ok?: string } | null>(null);
  const [name, setName] = useState("");
  const [head, setHead] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [eName, setEName] = useState("");
  const [eHead, setEHead] = useState("");
  const [armed, setArmed] = useState<string | null>(null);
  const run = (fn: () => Promise<{ error?: string; ok?: string } | null>, after?: () => void) =>
    start(async () => { const r = await fn(); setMsg(r); if (!r?.error) after?.(); });

  return (
    <div className="space-y-3">
      {canEdit && (
        <div className="flex flex-wrap gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New department, e.g. Marketing" className="input min-w-0 flex-1 basis-48 py-2" aria-label="Department name" />
          <select value={head} onChange={(e) => setHead(e.target.value)} className="input w-auto py-2" aria-label="Department head"><option value="">Head (optional)</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <button disabled={busy} onClick={() => run(() => createDepartmentAction(name, head), () => { setName(""); setHead(""); })} className="btn-primary py-2"><Plus size={15} /> Create</button>
        </div>
      )}
      {msg?.error && <p role="alert" className="text-sm text-rose-300">{msg.error}</p>}
      {msg?.ok && <p role="status" className="text-sm text-emerald-300">{msg.ok}</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {depts.map((d) => (
          <div key={d.id} className="glass p-4">
            {editing === d.id ? (
              <div className="space-y-2">
                <input value={eName} onChange={(e) => setEName(e.target.value)} className="input py-2" aria-label="Department name" />
                <select value={eHead} onChange={(e) => setEHead(e.target.value)} className="input py-2" aria-label="Department head"><option value="">No head</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
                <div className="flex gap-2">
                  <button disabled={busy} onClick={() => run(() => updateDepartmentAction(d.id, eName, eHead), () => setEditing(null))} className="btn-primary flex-1 py-2"><Check size={15} /> Save</button>
                  <button onClick={() => setEditing(null)} className="btn-ghost py-2" aria-label="Cancel"><X size={15} /></button>
                </div>
                <p className="text-[11px] text-white/40">Renaming also updates its people and their tasks.</p>
              </div>
            ) : (
              <>
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500/30 to-aqua-500/20 ring-1 ring-white/10"><Building2 size={18} className="text-brand-200" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{d.name}</p>
                    <p className="flex items-center gap-1.5 truncate text-xs text-white/45">{d.head ? <><Avatar name={d.head} size={16} />Head: {d.head}</> : "No head assigned"}</p>
                  </div>
                  {canEdit && (
                    <div className="flex shrink-0 gap-1">
                      <button onClick={() => { setEditing(d.id); setEName(d.name); setEHead(d.head_id ?? ""); setArmed(null); }} aria-label={`Edit ${d.name}`} className="grid h-8 w-8 place-items-center rounded-lg text-white/45 hover:bg-white/10 hover:text-white"><Pencil size={14} /></button>
                      {armed === d.id ? (
                        <button disabled={busy} onClick={() => run(() => deleteDepartmentAction(d.id), () => setArmed(null))} className="rounded-lg bg-rose-600 px-2 text-xs text-white">Delete?</button>
                      ) : (
                        <button onClick={() => setArmed(d.id)} aria-label={`Delete ${d.name}`} className="grid h-8 w-8 place-items-center rounded-lg text-white/45 hover:bg-rose-500/20 hover:text-rose-200"><Trash2 size={14} /></button>
                      )}
                    </div>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-white/[0.04] py-1.5"><p className="font-display text-base font-semibold">{d.people}</p><p className="text-white/40">people</p></div>
                  <div className="rounded-lg bg-white/[0.04] py-1.5"><p className="font-display text-base font-semibold">{d.open}</p><p className="text-white/40">open</p></div>
                  <div className="rounded-lg bg-white/[0.04] py-1.5"><p className={`font-display text-base font-semibold ${d.overdue ? "text-rose-300" : ""}`}>{d.overdue}</p><p className="text-white/40">overdue</p></div>
                </div>
                <div className="mt-3 flex items-center gap-2 text-[11px] text-white/45"><Progress value={d.completion} className="flex-1" /><span className="tabular-nums">{Math.round(d.completion)}% done · {d.onTime}% on time</span></div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
