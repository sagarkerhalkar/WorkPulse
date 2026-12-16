import { AlertTriangle, CheckCircle2, Clock, Hourglass, Inbox, Plus, ShieldCheck, Timer } from "lucide-react";
import Link from "next/link";
import { TaskCard, TaskRow } from "@/components/TaskCard";
import { AnimatedNumber, Empty, PageHeader, Progress, Tabs } from "@/components/ui";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { canAssign, isSuper } from "@/lib/permissions";
import { getCurrentUser, listPeople, reportsOf } from "@/lib/people";
import { byDepartment, isStale, summarize } from "@/lib/stats";
import { all } from "@/lib/store";
import { visibleTasks } from "@/lib/tasks";
import { isOpen, isOverdue, PRIORITY_ORDER, type Task } from "@/lib/types";
import { toCards } from "@/lib/view";

export const metadata = { title: "Overview" };

function Kpi({ label, value, suffix = "", tone = "", icon: Icon, hint, decimals = 0 }: { label: string; value: number; suffix?: string; tone?: string; icon: typeof Clock; hint?: string; decimals?: number }) {
  return (
    <div className="glass p-4">
      <div className="flex items-center justify-between text-xs text-white/50"><span>{label}</span><Icon size={15} /></div>
      <p className={`mt-1.5 font-display text-2xl font-semibold md:text-3xl ${tone}`}><AnimatedNumber value={value} suffix={suffix} decimals={decimals} /></p>
      {hint && <p className="mt-0.5 truncate text-[11px] text-white/40">{hint}</p>}
    </div>
  );
}

const byDeadline = (a: Task, b: Task) => a.deadline.localeCompare(b.deadline);
const byUrgency = (a: Task, b: Task) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || byDeadline(a, b);

export default async function Dashboard() {
  const me = (await getCurrentUser())!;
  const tasks = await visibleTasks(me);
  const today = fmtDate(Date.now());

  /* ------------------------------------------------ CEO / CEO's Office */
  if (isSuper(me)) {
    const recent = tasks.filter((t) => isOpen(t) || +new Date(t.created_at) > Date.now() - 30 * 86_400_000);
    const s = summarize(recent);
    const ext = (await all("extension_requests", { status: "pending" })).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const lists = {
      overdue: tasks.filter((t) => isOverdue(t)).sort(byUrgency),
      review: tasks.filter((t) => t.status === "submitted").sort(byDeadline),
      unacked: tasks.filter((t) => t.status === "assigned").sort(byDeadline),
      blocked: tasks.filter((t) => t.status === "blocked"),
      stale: tasks.filter((t) => isStale(t)),
      critical: tasks.filter((t) => isOpen(t) && t.priority === "critical").sort(byDeadline),
    };
    const cards = new Map((await toCards(Object.values(lists).flat().concat(tasks.filter((t) => ext.some((x) => x.task_id === t.id))))).map((c) => [c.id, c]));
    const people = await listPeople();
    const list = (arr: Task[], empty: string) =>
      arr.length ? (
        <div className="divide-y divide-white/5">
          {arr.slice(0, 5).map((t) => <TaskRow key={t.id} t={cards.get(t.id)!} />)}
          {arr.length > 5 && <Link href="/tasks" className="block pt-2.5 text-xs text-brand-200">+{arr.length - 5} more in Tasks →</Link>}
        </div>
      ) : <Empty>{empty}</Empty>;
    const depts = byDepartment(tasks.filter((t) => +new Date(t.created_at) > Date.now() - 30 * 86_400_000 || isOpen(t)));

    return (
      <div className="mx-auto max-w-7xl">
        <PageHeader title="Executive overview" subtitle={`${today} · last 30 days and everything still open`} action={<Link href="/tasks/new" className="btn-primary"><Plus size={16} /> Assign task</Link>} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <Kpi label="Open tasks" value={s.open} icon={Inbox} hint={`${s.notAcknowledged} not acknowledged`} />
          <Kpi label="Overdue" value={s.overdue} icon={AlertTriangle} tone={s.overdue ? "text-rose-300" : ""} hint={`${s.critical} critical open`} />
          <Kpi label="Under review" value={s.underReview} icon={Hourglass} tone="text-amber-200" hint="Waiting for approval" />
          <Kpi label="Completed" value={s.completed} icon={CheckCircle2} tone="text-emerald-300" hint="Approved & closed" />
          <Kpi label="Completion rate" value={s.completionRate} suffix="%" decimals={1} icon={ShieldCheck} hint="Closed ÷ assigned" />
          <Kpi label="On-time delivery" value={s.onTimeRate} suffix="%" icon={Timer} hint={s.avgDelayDays ? `Avg delay ${s.avgDelayDays} days` : "Submitted by original deadline"} />
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-3">
          <section className="glass min-w-0 p-4 md:p-5 xl:col-span-2">
            <h2 className="mb-2 font-semibold">Needs your attention</h2>
            <Tabs
              tabs={[
                { key: "overdue", label: "Overdue", count: lists.overdue.length, content: list(lists.overdue, "Nothing overdue.") },
                { key: "review", label: "Awaiting approval", count: lists.review.length, content: list(lists.review, "No submissions waiting.") },
                {
                  key: "ext", label: "Extension requests", count: ext.length,
                  content: ext.length ? (
                    <div className="divide-y divide-white/5">
                      {ext.slice(0, 5).map((x) => {
                        const c = cards.get(x.task_id);
                        return c ? <TaskRow key={x.id} t={c} right={<span className="text-right text-[11px] text-amber-200">to {fmtDateTime(x.requested_deadline)}</span>} /> : null;
                      })}
                    </div>
                  ) : <Empty>No pending requests.</Empty>,
                },
                { key: "unacked", label: "Not acknowledged", count: lists.unacked.length, content: list(lists.unacked, "Everyone has acknowledged their tasks.") },
                { key: "blocked", label: "Blocked", count: lists.blocked.length, content: list(lists.blocked, "No blockers reported.") },
                { key: "stale", label: "No recent update", count: lists.stale.length, content: list(lists.stale, "All active tasks have recent updates.") },
              ]}
            />
          </section>
          <section className="glass min-w-0 p-4 md:p-5">
            <div className="mb-3 flex items-baseline justify-between"><h2 className="font-semibold">Department performance</h2><Link href="/reports" className="text-xs text-brand-200">Reports →</Link></div>
            <ul className="space-y-3">
              {depts.slice(0, 7).map((d) => (
                <li key={d.department}>
                  <div className="flex items-baseline justify-between text-sm"><span className="truncate">{d.department}</span><span className="shrink-0 tabular-nums text-white/60">{d.completed}/{d.total} · <b className="text-white">{Math.round(d.completionRate)}%</b></span></div>
                  <Progress value={d.completionRate} className="mt-1.5" />
                  <p className="mt-1 text-[11px] text-white/40">On time {d.onTimeRate}%{d.overdue ? <span className="text-rose-300"> · {d.overdue} overdue</span> : ""}</p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[11px] text-white/35">{people.length} people · completion and on-time delivery are measured separately.</p>
          </section>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------ everyone else */
  const mine = tasks.filter((t) => t.assignee_id === me.id);
  const s = summarize(mine);
  const team = reportsOf(me, await listPeople());
  const teamTasks = tasks.filter((t) => team.has(t.assignee_id) && isOpen(t)).sort(byUrgency);
  const toReview = tasks.filter((t) => t.reviewer_id === me.id && t.status === "submitted");
  const openMine = mine.filter(isOpen).sort((a, b) => Number(isOverdue(b)) - Number(isOverdue(a)) || byDeadline(a, b));
  const unacked = mine.filter((t) => t.status === "assigned");
  const done = mine.filter((t) => t.status === "approved").sort((a, b) => (b.approved_at ?? "").localeCompare(a.approved_at ?? ""));
  const cards = new Map((await toCards([...openMine, ...teamTasks, ...toReview, ...done.slice(0, 9)])).map((c) => [c.id, c]));
  const grid = (arr: Task[], empty: string) => (arr.length ? <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{arr.slice(0, 9).map((t) => <TaskCard key={t.id} t={cards.get(t.id)!} />)}</div> : <Empty>{empty}</Empty>);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title={`Hi ${me.name.split(" ")[0]}`} subtitle={`${me.title} · ${today}`} action={canAssign(me) && <Link href="/tasks/new" className="btn-primary"><Plus size={16} /> Assign task</Link>} />
      {unacked.length > 0 && (
        <Link href={`/tasks/${unacked[0].id}`} className="mb-4 flex items-center gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-sm text-amber-100">
          <Hourglass size={18} className="shrink-0" />
          <span className="min-w-0 flex-1"><b>{unacked.length} new task{unacked.length > 1 ? "s" : ""} to acknowledge.</b> <span className="text-amber-200/80">Confirm you've received and understood {unacked.length > 1 ? "them" : "it"}.</span></span>
          <span className="shrink-0 text-xs underline">Open</span>
        </Link>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Active" value={s.open} icon={Inbox} />
        <Kpi label="Overdue" value={s.overdue} icon={AlertTriangle} tone={s.overdue ? "text-rose-300" : ""} />
        <Kpi label="Completed" value={s.completed} icon={CheckCircle2} tone="text-emerald-300" />
        <Kpi label="On-time delivery" value={s.onTimeRate} suffix="%" icon={Timer} />
      </div>
      <section className="mt-4 min-w-0">
        <Tabs
          tabs={[
            { key: "mine", label: "My tasks", count: openMine.length, content: grid(openMine, "No open tasks. Nice!") },
            ...(team.size ? [{ key: "team", label: "My team", count: teamTasks.length, content: grid(teamTasks, "Your team has no open tasks.") }] : []),
            ...(toReview.length ? [{ key: "review", label: "To review", count: toReview.length, content: grid(toReview, "") }] : []),
            { key: "done", label: "Completed", count: done.length, content: grid(done, "Nothing completed yet.") },
          ]}
        />
      </section>
    </div>
  );
}
