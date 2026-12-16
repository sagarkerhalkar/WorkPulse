"use client";

import { Pencil, Power, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { deletePersonAction, setActiveAction } from "./actions";
import { Avatar, Empty, Pager } from "@/components/ui";

type Row = { id: string; name: string; title: string; department: string; role: string; active: boolean; username: string | null; manager: string | null; open: number; overdue: number; onTime: number; completion: number; wa: boolean; tg: boolean };
const PER = 15;

export default function TeamList({ rows, canEdit }: { rows: Row[]; canEdit: boolean }) {
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [inactive, setInactive] = useState(false);
  const [page, setPage] = useState(1);
  const [arm, setArm] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ error?: string; ok?: string } | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  const act = (fn: () => Promise<{ error?: string; ok?: string } | null>) => start(async () => { const r = await fn(); setMsg(r); setArm(null); router.refresh(); });
  const depts = useMemo(() => [...new Set(rows.map((r) => r.department))].sort(), [rows]);
  const list = rows.filter((r) => r.active !== inactive && (!dept || r.department === dept) && (!q || `${r.name} ${r.title} ${r.username ?? ""}`.toLowerCase().includes(q.toLowerCase())));
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const shown = list.slice((Math.min(page, pages) - 1) * PER, Math.min(page, pages) * PER);
  const inactiveCount = rows.filter((r) => !r.active).length;

  return (
    <div className="glass p-3 md:p-4">
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-0 flex-1 basis-52"><Search size={15} className="absolute left-3 top-3 text-white/35" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search people" className="input py-2 pl-9" aria-label="Search people" /></div>
        <select value={dept} onChange={(e) => { setDept(e.target.value); setPage(1); }} className="input w-auto py-2" aria-label="Department"><option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}</select>
        {canEdit && inactiveCount > 0 && <button onClick={() => { setInactive(!inactive); setPage(1); }} className="btn-ghost py-2">{inactive ? "Show active" : `Inactive (${inactiveCount})`}</button>}
      </div>
      {msg && <p role={msg.error ? "alert" : "status"} className={`mb-3 rounded-xl px-3 py-2 text-sm ${msg.error ? "border border-rose-400/20 bg-rose-500/10 text-rose-200" : "border border-emerald-400/20 bg-emerald-500/10 text-emerald-200"}`}>{msg.error ?? msg.ok}</p>}
      {shown.length ? (
        <ul className="divide-y divide-white/5">
          {shown.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="flex min-w-0 flex-1 basis-60 items-center gap-3">
                <Avatar name={r.name} size={38} />
                <div className="min-w-0">
                  <p className="truncate font-medium">{r.name} <span className="ml-1 rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-normal text-white/55">{r.role}</span></p>
                  <p className="truncate text-xs text-white/45">{r.title} · {r.department}{r.manager ? ` · reports to ${r.manager}` : ""}{r.username ? ` · login ${r.username}` : ""}</p>
                </div>
              </div>
              <div className="flex items-center gap-4 text-center text-xs">
                <Link href={`/tasks?person=${r.id}`} className="hover:text-brand-200"><p className="font-display text-base font-semibold">{r.open}</p><p className="text-white/40">open</p></Link>
                <div><p className={`font-display text-base font-semibold ${r.overdue ? "text-rose-300" : ""}`}>{r.overdue}</p><p className="text-white/40">overdue</p></div>
                <div><p className="font-display text-base font-semibold">{r.onTime}%</p><p className="text-white/40">on time</p></div>
                <div className="hidden sm:block"><p className="text-[11px]"><span className={r.wa ? "text-emerald-300" : "text-white/25"}>WA</span> · <span className={r.tg ? "text-sky-300" : "text-white/25"}>TG</span></p><p className="text-white/40">alerts</p></div>
                {canEdit && (
                  <div className="flex items-center gap-1">
                    <Link href={`/team/${r.id}`} aria-label={`Edit ${r.name}`} title="Edit" className="grid h-9 w-9 place-items-center rounded-lg text-white/45 hover:bg-white/10 hover:text-white"><Pencil size={15} /></Link>
                    <button disabled={busy} onClick={() => act(() => setActiveAction(r.id, !r.active))} aria-label={r.active ? `Disable ${r.name}` : `Enable ${r.name}`} title={r.active ? "Disable login (keeps history)" : "Enable login"} className={`grid h-9 w-9 place-items-center rounded-lg hover:bg-white/10 ${r.active ? "text-amber-200/70 hover:text-amber-200" : "text-emerald-300/80 hover:text-emerald-300"}`}><Power size={15} /></button>
                    {arm === r.id ? (
                      <button disabled={busy} onClick={() => act(() => deletePersonAction(r.id))} className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-rose-500">Confirm delete</button>
                    ) : (
                      <button onClick={() => setArm(r.id)} aria-label={`Delete ${r.name}`} title="Delete permanently (only if no history)" className="grid h-9 w-9 place-items-center rounded-lg text-white/35 hover:bg-white/10 hover:text-rose-300"><Trash2 size={15} /></button>
                    )}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : <Empty>No one matches.</Empty>}
      <Pager page={Math.min(page, pages)} pages={pages} onPage={setPage} />
    </div>
  );
}
