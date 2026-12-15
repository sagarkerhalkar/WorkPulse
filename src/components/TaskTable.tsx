"use client";

import { format } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import { Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { isOverdue, type Employee, type Task } from "@/lib/types";
import { Avatar, PriorityTag, StatusBadge } from "./ui";

const TABS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "overdue", label: "Overdue" },
  { key: "completed", label: "Completed" },
  { key: "rework", label: "Rework" },
] as const;

export default function TaskTable({ tasks, people, meId }: { tasks: Task[]; people: Pick<Employee, "id" | "name" | "department">[]; meId: string }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("pending");
  const [q, setQ] = useState("");
  const [who, setWho] = useState("");
  const [dept, setDept] = useState("");
  const [mine, setMine] = useState(false);
  const name = (id: string) => people.find((p) => p.id === id)?.name ?? "—";
  const depts = useMemo(() => [...new Set(tasks.map((t) => t.department))].sort(), [tasks]);

  const counts = useMemo(
    () => ({
      all: tasks.length,
      pending: tasks.filter((t) => t.status !== "completed").length,
      overdue: tasks.filter((t) => isOverdue(t)).length,
      completed: tasks.filter((t) => t.status === "completed").length,
      rework: tasks.filter((t) => t.status === "rework").length,
    }),
    [tasks],
  );

  const rows = tasks.filter((t) => {
    if (tab === "pending" && t.status === "completed") return false;
    if (tab === "overdue" && !isOverdue(t)) return false;
    if (tab === "completed" && t.status !== "completed") return false;
    if (tab === "rework" && t.status !== "rework") return false;
    if (who && t.assigned_to !== who) return false;
    if (dept && t.department !== dept) return false;
    if (mine && t.assigned_to !== meId) return false;
    if (q && !`${t.title} ${name(t.assigned_to)}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="glass overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/5 p-4">
        <div className="flex gap-1 rounded-xl bg-white/[0.03] p-1">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)} className={`relative rounded-lg px-3 py-1.5 text-sm transition ${tab === t.key ? "text-white" : "text-white/50 hover:text-white"}`}>
              {tab === t.key && <motion.span layoutId="tab" className="absolute inset-0 rounded-lg bg-white/10" />}
              <span className="relative">{t.label} <span className="text-white/40">{counts[t.key]}</span></span>
            </button>
          ))}
        </div>
        <div className="relative ml-auto min-w-[200px] flex-1 md:max-w-xs">
          <Search size={15} className="absolute left-3 top-3 text-white/35" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tasks or people" className="input py-2 pl-9" />
        </div>
        <select value={dept} onChange={(e) => setDept(e.target.value)} className="input w-auto py-2">
          <option value="">All departments</option>
          {depts.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select value={who} onChange={(e) => setWho(e.target.value)} className="input w-auto py-2">
          <option value="">Everyone</option>
          {people.filter((p) => tasks.some((t) => t.assigned_to === p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm text-white/60"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} className="accent-brand-500" /> Only mine</label>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="text-left text-xs uppercase tracking-wider text-white/40">
            <tr>
              <th className="px-5 py-3 font-medium">Task</th>
              <th className="px-5 py-3 font-medium">Owner</th>
              <th className="px-5 py-3 font-medium">Assigned by</th>
              <th className="px-5 py-3 font-medium">Deadline</th>
              <th className="px-5 py-3 font-medium">Priority</th>
              <th className="px-5 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            <AnimatePresence initial={false}>
              {rows.slice(0, 200).map((t, i) => (
                <motion.tr key={t.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 12) * 0.02 } }} exit={{ opacity: 0 }} className="border-t border-white/5 transition hover:bg-white/[0.03]">
                  <td className="px-5 py-3.5">
                    <Link href={`/tasks/${t.id}`} className="font-medium text-white hover:text-brand-200">{t.title}</Link>
                    <p className="text-xs text-white/40">{t.department}</p>
                  </td>
                  <td className="px-5 py-3.5"><span className="flex items-center gap-2"><Avatar name={name(t.assigned_to)} size={26} />{name(t.assigned_to)}</span></td>
                  <td className="px-5 py-3.5 text-white/60">{name(t.assigned_by)}</td>
                  <td className="px-5 py-3.5 tabular-nums text-white/70">{format(new Date(t.deadline), "d MMM yyyy, h:mm a")}</td>
                  <td className="px-5 py-3.5"><PriorityTag priority={t.priority} /></td>
                  <td className="px-5 py-3.5"><StatusBadge status={t.status} overdue={isOverdue(t)} /></td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
        {!rows.length && <p className="p-10 text-center text-white/45">No tasks match these filters.</p>}
      </div>
    </div>
  );
}
