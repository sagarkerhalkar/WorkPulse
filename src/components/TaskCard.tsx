import { CalendarClock, GitBranch, NotebookPen } from "lucide-react";
import Link from "next/link";
import { fmtDay, relDeadline } from "@/lib/format";
import { isOverdue, type Task } from "@/lib/types";
import { Avatar, PriorityTag, Progress, StatusBadge } from "./ui";

export type CardTask = Pick<Task, "id" | "code" | "title" | "status" | "priority" | "deadline" | "department" | "extension_count" | "assignee_id" | "meeting_id"> & {
  owner: string;
  done: number;
  subs: number;
  meeting?: string | null;
};

/** Card used in registers and dashboards (mirrors the concept prototype). */
export function TaskCard({ t }: { t: CardTask }) {
  const overdue = isOverdue(t);
  const pct = t.subs ? Math.round((t.done / t.subs) * 100) : t.status === "approved" ? 100 : t.status === "submitted" ? 90 : 0;
  return (
    <Link href={`/tasks/${t.id}`} className="glass group block p-4 transition hover:border-brand-400/40 hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-400">
      <div className="flex items-start justify-between gap-3">
        <p className="line-clamp-2 font-medium leading-snug text-white group-hover:text-brand-100">{t.title}</p>
        <StatusBadge status={t.status} overdue={overdue} />
      </div>
      <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs text-white/45">
        <span className="font-mono">{t.code}</span>·<span className="inline-flex items-center gap-1"><Avatar name={t.owner} size={16} />{t.owner}</span>·
        <span className={overdue ? "text-rose-300" : ""}><CalendarClock size={11} className="mr-0.5 inline" />{fmtDay(t.deadline)}</span>
      </p>
      <div className="mt-3 flex items-center gap-2">
        <PriorityTag priority={t.priority} />
        {t.extension_count > 0 && <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-[11px] text-white/50" title="Deadline extensions">+{t.extension_count} ext.</span>}
        {t.meeting && <span className="truncate text-[11px] text-white/40"><NotebookPen size={11} className="mr-0.5 inline" />{t.meeting}</span>}
        <span className="ml-auto text-[11px] text-white/45"><GitBranch size={11} className="mr-0.5 inline" />{t.done}/{t.subs} subtasks</span>
      </div>
      <Progress value={pct} tone={overdue ? "bad" : t.status === "approved" ? "good" : "brand"} className="mt-2.5" />
      <p className="mt-1.5 text-right text-[11px] text-white/35">{t.status === "approved" ? "Closed" : relDeadline(t.deadline)}</p>
    </Link>
  );
}

/** Compact one-line row for attention lists. */
export function TaskRow({ t, right }: { t: CardTask; right?: React.ReactNode }) {
  const overdue = isOverdue(t);
  return (
    <Link href={`/tasks/${t.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition hover:bg-white/[0.04]">
      <Avatar name={t.owner} size={30} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{t.title}</p>
        <p className="truncate text-xs text-white/45"><span className="font-mono">{t.code}</span> · {t.owner} · <span className={overdue ? "text-rose-300" : ""}>{relDeadline(t.deadline)}</span></p>
      </div>
      {right ?? <StatusBadge status={t.status} overdue={overdue} />}
    </Link>
  );
}
