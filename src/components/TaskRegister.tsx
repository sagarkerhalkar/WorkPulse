"use client";

import { Download, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { isOverdue } from "@/lib/types";
import { TaskCard, type CardTask } from "./TaskCard";
import { Empty, Pager } from "./ui";

const VIEWS = [
  { key: "open", label: "Open" },
  { key: "overdue", label: "Overdue" },
  { key: "review", label: "Under review" },
  { key: "unacked", label: "Not acknowledged" },
  { key: "blocked", label: "Blocked / on hold" },
  { key: "closed", label: "Closed" },
  { key: "all", label: "All" },
] as const;
type View = (typeof VIEWS)[number]["key"];

const test: Record<View, (t: CardTask) => boolean> = {
  open: (t) => t.status !== "approved" && t.status !== "cancelled",
  overdue: (t) => isOverdue(t),
  review: (t) => t.status === "submitted",
  unacked: (t) => t.status === "assigned",
  blocked: (t) => t.status === "blocked" || t.status === "on_hold",
  closed: (t) => t.status === "approved" || t.status === "cancelled",
  all: () => true,
};

export default function TaskRegister({ tasks, people, meetings, initial }: { tasks: CardTask[]; people: { id: string; name: string }[]; meetings: { id: string; title: string }[]; initial?: { view?: string; meeting?: string; person?: string } }) {
  const [view, setView] = useState<View>((VIEWS.find((v) => v.key === initial?.view)?.key as View) ?? "open");
  const [q, setQ] = useState("");
  const [person, setPerson] = useState(initial?.person ?? "");
  const [dept, setDept] = useState("");
  const [meeting, setMeeting] = useState(initial?.meeting ?? "");
  const [prio, setPrio] = useState("");
  const [showFilters, setShowFilters] = useState(Boolean(initial?.meeting || initial?.person));
  const [page, setPage] = useState(1);
  const [PER_PAGE, setPer] = useState(12);
  useEffect(() => setPer(window.matchMedia("(max-width: 639px)").matches ? 6 : 12), []);
  const depts = useMemo(() => [...new Set(tasks.map((t) => t.department))].sort(), [tasks]);

  const rows = tasks.filter((t) => {
    if (!test[view](t)) return false;
    if (person && t.assignee_id !== person) return false;
    if (dept && t.department !== dept) return false;
    if (meeting && t.meeting_id !== meeting) return false;
    if (prio && t.priority !== prio) return false;
    if (q) {
      const hay = `${t.code} ${t.title} ${t.owner} ${t.department} ${t.meeting ?? ""}`.toLowerCase();
      if (!q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const shown = rows.slice((Math.min(page, pages) - 1) * PER_PAGE, Math.min(page, pages) * PER_PAGE);
  const filters = [person, dept, meeting, prio].filter(Boolean).length;
  const reset = (fn: () => void) => { fn(); setPage(1); };

  return (
    <div>
      <div className="glass p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 basis-40">
            <Search size={15} className="absolute left-3 top-3 text-white/35" />
            <input value={q} onChange={(e) => reset(() => setQ(e.target.value))} placeholder="Search ID (NT-2026-001), title, person, meeting" className="input py-2 pl-9" aria-label="Search tasks" />
          </div>
          <button onClick={() => setShowFilters((v) => !v)} className="btn-ghost py-2" aria-expanded={showFilters}><SlidersHorizontal size={15} /> Filters{filters ? ` (${filters})` : ""}</button>
          <a href="/api/export?type=tasks" className="btn-ghost py-2" title="Download as CSV (opens in Excel)"><Download size={15} /><span className="hidden sm:inline">Export</span></a>
        </div>
        {showFilters && (
          <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
            <select value={person} onChange={(e) => reset(() => setPerson(e.target.value))} className="input py-2" aria-label="Assignee"><option value="">Everyone</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <select value={dept} onChange={(e) => reset(() => setDept(e.target.value))} className="input py-2" aria-label="Department"><option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}</select>
            <select value={meeting} onChange={(e) => reset(() => setMeeting(e.target.value))} className="input py-2" aria-label="Meeting"><option value="">Any meeting</option>{meetings.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select>
            <select value={prio} onChange={(e) => reset(() => setPrio(e.target.value))} className="input py-2" aria-label="Priority"><option value="">Any priority</option><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select>
            {filters > 0 && <button onClick={() => reset(() => { setPerson(""); setDept(""); setMeeting(""); setPrio(""); })} className="col-span-2 flex items-center gap-1 text-xs text-white/50 hover:text-white md:col-span-4"><X size={13} /> Clear filters</button>}
          </div>
        )}
        <div role="tablist" className="no-scrollbar -mx-1 mt-2 flex gap-1 overflow-x-auto px-1">
          {VIEWS.map((v) => {
            const n = tasks.filter(test[v.key]).length;
            return (
              <button key={v.key} role="tab" aria-selected={view === v.key} onClick={() => reset(() => setView(v.key))} className={`shrink-0 rounded-lg px-3 py-1.5 text-sm transition ${view === v.key ? "bg-white/10 text-white" : "text-white/50 hover:text-white"}`}>
                {v.label} <span className="text-white/35">{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="mb-2 mt-4 text-xs text-white/40">{rows.length} task{rows.length === 1 ? "" : "s"}</p>
      {shown.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{shown.map((t) => <TaskCard key={t.id} t={t} />)}</div> : <Empty>No tasks match.</Empty>}
      <Pager page={Math.min(page, pages)} pages={pages} onPage={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
    </div>
  );
}
