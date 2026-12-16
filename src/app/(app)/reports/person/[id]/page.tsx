import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusDonut, TrendChart } from "@/components/Charts";
import { TaskRow } from "@/components/TaskCard";
import { Avatar, Empty, Tabs } from "@/components/ui";
import { Gauge, HeatGrid, PulseOrb, RankBars } from "@/components/viz";
import { isSuper } from "@/lib/permissions";
import { getCurrentUser, listAllPeople, reportsOf } from "@/lib/people";
import { dailyCounts, delayBuckets, healthScore, summarize, trend } from "@/lib/stats";
import { all } from "@/lib/store";
import { isOpen, isOverdue, ROLE_LABEL } from "@/lib/types";
import { toCards } from "@/lib/view";

export const metadata = { title: "Person report" };

export default async function PersonReport({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [me, people] = await Promise.all([getCurrentUser(), listAllPeople()]);
  const person = people.find((p) => p.id === id);
  if (!me || !person) notFound();
  if (!isSuper(me) && me.id !== id && !reportsOf(me, people).has(id)) notFound();
  const tasks = (await all("tasks", { assignee_id: id })).filter((t) => t.status !== "cancelled").sort((a, b) => b.created_at.localeCompare(a.created_at));
  const s = summarize(tasks);
  const open = tasks.filter(isOpen).sort((a, b) => Number(isOverdue(b)) - Number(isOverdue(a)) || a.deadline.localeCompare(b.deadline));
  const closed = tasks.filter((t) => t.status === "approved");
  const cards = new Map((await toCards([...open, ...closed.slice(0, 10)])).map((c) => [c.id, c]));
  const delays = delayBuckets(tasks);
  const manager = people.find((p) => p.id === person.manager_id);

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/reports?tab=people" className="mb-4 inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white"><ArrowLeft size={15} /> Reports</Link>
      <section className="glass relative overflow-hidden p-4 md:p-6">
        <div aria-hidden className="absolute inset-0 grid-bg opacity-30" />
        <div className="relative grid items-center gap-6 lg:grid-cols-[1fr_240px_1.4fr]">
          <div className="flex items-center gap-4">
            <Avatar name={person.name} size={64} />
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-semibold">{person.name}</h1>
              <p className="text-sm text-white/55">{person.title} · {person.department}</p>
              <p className="text-xs text-white/40">{ROLE_LABEL[person.role]}{manager ? ` · reports to ${manager.name}` : ""}{person.active ? "" : " · disabled"}</p>
            </div>
          </div>
          <PulseOrb score={healthScore(s)} label="Delivery score" />
          <div className="grid grid-cols-3 justify-items-center gap-2">
            <Gauge value={s.completionRate} label="Completion" size={92} decimals={0} sub={`${s.completed}/${s.total}`} />
            <Gauge value={s.onTimeRate} label="On time" size={92} sub={s.avgDelayDays ? `avg ${s.avgDelayDays}d late` : "—"} />
            <Gauge value={s.open ? 100 - Math.min(100, (s.overdue / s.open) * 100) : 100} label="Not overdue" size={92} sub={`${s.overdue} overdue now`} />
          </div>
        </div>
      </section>
      <section className="glass mt-4 min-w-0 p-4 md:p-5">
        <Tabs
          tabs={[
            {
              key: "trend", label: "Performance",
              content: (
                <div className="grid gap-5 lg:grid-cols-3">
                  <div className="min-w-0 lg:col-span-2"><TrendChart data={trend(tasks, 182)} /></div>
                  <StatusDonut data={[{ name: "Closed", value: s.completed }, { name: "In progress", value: tasks.filter((t) => ["in_progress", "acknowledged"].includes(t.status)).length }, { name: "Not acknowledged", value: s.notAcknowledged }, { name: "Under review", value: s.underReview }, { name: "Overdue", value: s.overdue }]} />
                  <div className="min-w-0 lg:col-span-2"><h3 className="mb-2 text-sm font-semibold">Closed per day · last 12 weeks</h3><HeatGrid days={dailyCounts(tasks.map((t) => t.approved_at), 84)} /></div>
                  <div><h3 className="mb-2 text-sm font-semibold">Submission timing</h3><RankBars suffix="" rows={delays.map((d) => ({ label: d.label, value: d.value }))} /></div>
                </div>
              ),
            },
            { key: "open", label: "Open tasks", count: open.length, content: open.length ? <div className="divide-y divide-white/5">{open.map((t) => <TaskRow key={t.id} t={cards.get(t.id)!} />)}</div> : <Empty>No open tasks.</Empty> },
            { key: "done", label: "Recently closed", count: closed.length, content: closed.length ? <div className="divide-y divide-white/5">{closed.slice(0, 10).map((t) => <TaskRow key={t.id} t={cards.get(t.id)!} />)}</div> : <Empty>Nothing closed yet.</Empty> },
          ]}
        />
      </section>
    </div>
  );
}
