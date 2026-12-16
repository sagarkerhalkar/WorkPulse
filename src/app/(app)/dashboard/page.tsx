import { CalendarClock, Hourglass, Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import ActivityFeed from "@/components/ActivityFeed";
import { TrendChart } from "@/components/Charts";
import { TaskCard, TaskRow } from "@/components/TaskCard";
import { Empty, PageHeader, Tabs } from "@/components/ui";
import {Bars3D, PulseOrb, StatTile } from "@/components/viz";
import { toneFor } from "@/lib/tone";
import { feedFor } from "@/lib/feed";
import { fmtDate, fmtDateTime, relDeadline } from "@/lib/format";
import { canAssign, isSuper } from "@/lib/permissions";
import { getCurrentUser, listAllPeople, listPeople, reportsOf } from "@/lib/people";
import { byDepartment, healthScore, isStale, summarize, trend, weekly, weeklyOnTime } from "@/lib/stats";
import { all } from "@/lib/store";
import { visibleTasks } from "@/lib/tasks";
import { isOpen, isOverdue, PRIORITY_ORDER, type Task } from "@/lib/types";
import { toCards } from "@/lib/view";

export const metadata = { title: "Overview" };

const byDeadline = (a: Task, b: Task) => a.deadline.localeCompare(b.deadline);
const byUrgency = (a: Task, b: Task) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || byDeadline(a, b);
const greet = () => {
  const h = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export default async function Dashboard() {
  const me = (await getCurrentUser())!;
  const [tasks, everyone] = await Promise.all([visibleTasks(me), listAllPeople()]);
  const today = fmtDate(Date.now());
  const recent = (ts: Task[]) => ts.filter((t) => isOpen(t) || +new Date(t.created_at) > Date.now() - 30 * 86_400_000);

  /* ================================================= CEO / CEO's Office */
  if (isSuper(me)) {
    const s = summarize(recent(tasks));
    const score = healthScore(s);
    const ext = (await all("extension_requests", { status: "pending" })).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const lists = {
      overdue: tasks.filter((t) => isOverdue(t)).sort(byUrgency),
      review: tasks.filter((t) => t.status === "submitted").sort(byDeadline),
      unacked: tasks.filter((t) => t.status === "assigned").sort(byDeadline),
      blocked: tasks.filter((t) => t.status === "blocked"),
      stale: tasks.filter((t) => isStale(t)),
    };
    const extTasks = tasks.filter((t) => ext.some((x) => x.task_id === t.id));
    const cards = new Map((await toCards([...Object.values(lists).flat(), ...extTasks])).map((c) => [c.id, c]));
    const feed = await feedFor(tasks, everyone, 6);
    const depts = byDepartment(recent(tasks)).filter((d) => d.total > 0).slice(0, 7);
    const people = await listPeople();
    const list = (arr: Task[], empty: string) =>
      arr.length ? (
        <div className="divide-y divide-white/5">
          {arr.slice(0, 5).map((t) => <TaskRow key={t.id} t={cards.get(t.id)!} />)}
          {arr.length > 5 && <Link href="/tasks" className="block pt-2.5 text-xs text-brand-200">+{arr.length - 5} more in Tasks →</Link>}
        </div>
      ) : <Empty>{empty}</Empty>;

    return (
      <div className="mx-auto max-w-7xl">
        <PageHeader title={`${greet()}, ${me.name.split(" ")[0]}`} subtitle={`Executive overview · ${today} · ${people.length} people`} action={<Link href="/tasks/new" className="btn-primary"><Plus size={16} /> Assign task</Link>} />

        {/* Row 1: 3D health + KPIs */}
        <div className="grid gap-4 lg:grid-cols-12">
          <section className="glass relative overflow-hidden p-5 lg:col-span-4">
            <div aria-hidden className="absolute inset-0 grid-bg opacity-40" />
            <div className="relative">
              <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-white/50"><Sparkles size={13} /> Organisation pulse</p>
              <PulseOrb score={score} label="Execution health" sub={score >= 75 ? "On track" : score >= 55 ? "Needs attention" : "At risk"} />
              <div className="mt-6 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl bg-white/[0.04] p-2"><p className="font-display text-lg font-semibold text-rose-300">{s.overdue}</p><p className="text-white/45">overdue</p></div>
                <div className="rounded-xl bg-white/[0.04] p-2"><p className="font-display text-lg font-semibold text-amber-200">{s.underReview}</p><p className="text-white/45">to approve</p></div>
                <div className="rounded-xl bg-white/[0.04] p-2"><p className="font-display text-lg font-semibold">{s.notAcknowledged}</p><p className="text-white/45">unacked</p></div>
              </div>
            </div>
          </section>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-8">
            <StatTile label="Open tasks" value={s.open} hint={`${s.critical} critical`} spark={weekly(tasks.map((t) => t.created_at))} />
            <StatTile label="Completed" value={s.completed} hint="Approved & closed" valueTone="text-emerald-300" tone="good" spark={weekly(tasks.map((t) => t.approved_at))} />
            <StatTile label="Overdue" value={s.overdue} hint={`${s.stale} with no recent update`} valueTone={s.overdue ? "text-rose-300" : ""} tone="bad" />
            <StatTile label="Completion rate" value={s.completionRate} suffix="%" decimals={1} hint="Closed ÷ assigned" tone={toneFor(s.completionRate)} />
            <StatTile label="On-time delivery" value={s.onTimeRate} suffix="%" hint={s.avgDelayDays ? `Avg delay ${s.avgDelayDays} days` : "By original deadline"} tone={toneFor(s.onTimeRate)} spark={weeklyOnTime(tasks)} />
            <StatTile label="Extensions ×2+" value={s.extended} hint={`${ext.length} request${ext.length === 1 ? "" : "s"} pending`} tone="warn" />
          </div>
        </div>

        {/* Row 2: trend + live feed */}
        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <section className="glass min-w-0 p-4 md:p-5 lg:col-span-8">
            <div className="mb-2 flex items-baseline justify-between"><h2 className="font-semibold">Execution trend · 90 days</h2><Link href="/reports" className="text-xs text-brand-200">Full reports →</Link></div>
            <TrendChart data={trend(tasks, 90)} height={330} />
          </section>
          <section className="glass min-w-0 p-4 md:p-5 lg:col-span-4">
            <h2 className="mb-3 flex items-center gap-2 font-semibold"><span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" /></span>Live activity</h2>
            <ActivityFeed items={feed} />
          </section>
        </div>

        {/* Row 3: attention + 3D departments */}
        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <section className="glass min-w-0 p-4 md:p-5 lg:col-span-7">
            <h2 className="mb-2 font-semibold">Needs your attention</h2>
            <Tabs
              tabs={[
                { key: "overdue", label: "Overdue", count: lists.overdue.length, content: list(lists.overdue, "Nothing overdue.") },
                { key: "review", label: "To approve", count: lists.review.length, content: list(lists.review, "No submissions waiting.") },
                {
                  key: "ext", label: "Extensions", count: ext.length,
                  content: ext.length ? <div className="divide-y divide-white/5">{ext.slice(0, 5).map((x) => { const c = cards.get(x.task_id); return c ? <TaskRow key={x.id} t={c} right={<span className="text-right text-[11px] text-amber-200">to {fmtDateTime(x.requested_deadline)}</span>} /> : null; })}</div> : <Empty>No pending requests.</Empty>,
                },
                { key: "unacked", label: "Not acknowledged", count: lists.unacked.length, content: list(lists.unacked, "Everyone has acknowledged their tasks.") },
                { key: "blocked", label: "Blocked", count: lists.blocked.length, content: list(lists.blocked, "No blockers.") },
                { key: "stale", label: "No update", count: lists.stale.length, content: list(lists.stale, "All active tasks have recent updates.") },
              ]}
            />
          </section>
          <section className="glass min-w-0 p-4 md:p-5 lg:col-span-5">
            <div className="flex items-baseline justify-between"><h2 className="font-semibold">Departments · completion</h2><span className="text-[11px] text-white/40">last 30 days + open</span></div>
            <Bars3D height={150} items={depts.map((d) => ({ label: d.department, value: d.completionRate, sub: `on time ${d.onTimeRate}%` }))} />
          </section>
        </div>
      </div>
    );
  }

  /* ================================================= everyone else */
  const mine = tasks.filter((t) => t.assignee_id === me.id);
  const s = summarize(recent(mine));
  const allMine = summarize(mine);
  const team = reportsOf(me, await listPeople());
  const teamTasks = tasks.filter((t) => team.has(t.assignee_id) && isOpen(t)).sort(byUrgency);
  const toReview = tasks.filter((t) => t.reviewer_id === me.id && t.status === "submitted");
  const openMine = mine.filter(isOpen).sort((a, b) => Number(isOverdue(b)) - Number(isOverdue(a)) || byDeadline(a, b));
  const unacked = mine.filter((t) => t.status === "assigned");
  const done = mine.filter((t) => t.status === "approved").sort((a, b) => (b.approved_at ?? "").localeCompare(a.approved_at ?? ""));
  const upcoming = openMine.filter((t) => !isOverdue(t)).slice(0, 5);
  const cards = new Map((await toCards([...openMine, ...teamTasks, ...toReview, ...done.slice(0, 9)])).map((c) => [c.id, c]));
  const feed = await feedFor([...mine, ...teamTasks], everyone, 6);
  const grid = (arr: Task[], empty: string) => (arr.length ? <div className="grid gap-3 md:grid-cols-2">{arr.slice(0, 6).map((t) => <TaskCard key={t.id} t={cards.get(t.id)!} />)}</div> : <Empty>{empty}</Empty>);
  const score = healthScore(allMine);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title={`${greet()}, ${me.name.split(" ")[0]}`} subtitle={`${me.title} · ${today}`} action={canAssign(me) && <Link href="/tasks/new" className="btn-primary"><Plus size={16} /> Assign task</Link>} />
      {unacked.length > 0 && (
        <Link href={`/tasks/${unacked[0].id}`} className="mb-4 flex items-center gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-sm text-amber-100">
          <Hourglass size={18} className="shrink-0" />
          <span className="min-w-0 flex-1"><b>{unacked.length} new task{unacked.length > 1 ? "s" : ""} to acknowledge.</b> <span className="text-amber-200/80">Confirm you&apos;ve received and understood {unacked.length > 1 ? "them" : "it"}.</span></span>
          <span className="shrink-0 text-xs underline">Open</span>
        </Link>
      )}
      <div className="grid gap-4 lg:grid-cols-12">
        <section className="glass relative overflow-hidden p-5 lg:col-span-4">
          <div aria-hidden className="absolute inset-0 grid-bg opacity-40" />
          <div className="relative"><PulseOrb score={score} label="My delivery score" sub={`On time ${allMine.onTimeRate}% · completion ${Math.round(allMine.completionRate)}%`} /></div>
        </section>
        <div className="grid grid-cols-2 gap-3 lg:col-span-8">
          <StatTile label="Active" value={s.open} hint={`${unacked.length} to acknowledge`} spark={weekly(mine.map((t) => t.created_at))} />
          <StatTile label="Overdue" value={s.overdue} valueTone={s.overdue ? "text-rose-300" : ""} tone="bad" hint={s.overdue ? "Update or request an extension" : "Nothing late"} />
          <StatTile label="Completed" value={allMine.completed} valueTone="text-emerald-300" tone="good" spark={weekly(mine.map((t) => t.approved_at))} />
          <StatTile label="On-time delivery" value={allMine.onTimeRate} suffix="%" tone={toneFor(allMine.onTimeRate)} spark={weeklyOnTime(mine)} />
        </div>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <section className="min-w-0 lg:col-span-8">
          <Tabs
            tabs={[
              { key: "mine", label: "My tasks", count: openMine.length, content: grid(openMine, "No open tasks. Nice!") },
              ...(team.size ? [{ key: "team", label: "My team", count: teamTasks.length, content: grid(teamTasks, "Your team has no open tasks.") }] : []),
              ...(toReview.length ? [{ key: "review", label: "To review", count: toReview.length, content: grid(toReview, "") }] : []),
              { key: "done", label: "Completed", count: done.length, content: grid(done, "Nothing completed yet.") },
            ]}
          />
        </section>
        <aside className="min-w-0 space-y-4 lg:col-span-4">
          <section className="glass p-4">
            <h2 className="mb-2 flex items-center gap-2 font-semibold"><CalendarClock size={16} /> Coming up</h2>
            {upcoming.length ? <ul className="space-y-2">{upcoming.map((t) => <li key={t.id}><Link href={`/tasks/${t.id}`} className="flex items-center gap-3 rounded-lg px-1 py-1 hover:bg-white/[0.03]"><span className="w-12 shrink-0 rounded-lg bg-white/5 py-1 text-center text-[11px] leading-tight text-white/70">{new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(new Date(t.deadline))}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm">{t.title}</span><span className="text-[11px] text-white/40">{relDeadline(t.deadline)}</span></span></Link></li>)}</ul> : <Empty>No upcoming deadlines.</Empty>}
          </section>
          <section className="glass p-4"><h2 className="mb-3 font-semibold">Recent activity</h2><ActivityFeed items={feed} /></section>
        </aside>
      </div>
    </div>
  );
}
