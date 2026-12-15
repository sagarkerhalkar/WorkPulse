import { formatDistanceToNowStrict } from "date-fns";
import { AlertTriangle, CheckCircle2, Clock, Plus, Star, TrendingUp } from "lucide-react";
import Link from "next/link";
import { DeptBars, StatusDonut, TrendChart } from "@/components/Charts";
import { AnimatedNumber, Avatar, PageHeader, PriorityTag, StaggerItem, Stagger, StatusBadge, TiltCard } from "@/components/ui";
import { getCurrentUser, listEmployees, listVisibleTasks } from "@/lib/repo";
import { byDepartment, byEmployee, inPeriod, summarize, trend } from "@/lib/stats";
import { isOverdue } from "@/lib/types";

export const metadata = { title: "Overview" };

export default async function Dashboard() {
  const me = (await getCurrentUser())!;
  const [tasks, people] = await Promise.all([listVisibleTasks(me), listEmployees()]);
  const name = (id: string) => people.find((p) => p.id === id)?.name ?? "Unknown";
  const recent = tasks.filter((t) => inPeriod(t, 30) || t.status !== "completed");
  const s = summarize(recent);
  const overdue = tasks.filter((t) => isOverdue(t)).sort((a, b) => a.deadline.localeCompare(b.deadline));
  const dueSoon = tasks
    .filter((t) => t.status !== "completed" && !isOverdue(t))
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 6);
  const leader = me.role !== "employee";
  const hour = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const kpis = [
    { label: "Completion rate", value: s.completionRate, suffix: "%", icon: TrendingUp, tone: "from-brand-500/30", hint: `${s.completed} of ${s.total} in the last 30 days` },
    { label: "Delivered on time", value: s.onTimeRate, suffix: "%", icon: Clock, tone: "from-aqua-500/30", hint: "Completed before deadline" },
    { label: "Overdue now", value: s.overdue, suffix: "", icon: AlertTriangle, tone: "from-rose-500/30", hint: `${s.pending} pending in total` },
    { label: "Quality score", value: s.avgRating, suffix: "/5", icon: Star, tone: "from-amber-500/30", hint: "Average review rating", decimals: 1 },
  ];

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title={`${greet}, ${me.name.split(" ")[0]}`}
        subtitle={leader ? "Here is how your organisation is moving today." : "Here is your work for today."}
        action={leader && <Link href="/tasks/new" className="btn-primary"><Plus size={16} /> Assign work</Link>}
      />

      <Stagger className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <StaggerItem key={k.label}>
            <TiltCard intensity={6} className={`bg-gradient-to-br ${k.tone} to-transparent p-5`}>
              <div className="flex items-center justify-between text-white/60">
                <span className="text-sm">{k.label}</span>
                <k.icon size={18} />
              </div>
              <p className="mt-3 font-display text-4xl font-semibold"><AnimatedNumber value={k.value} suffix={k.suffix} decimals={k.decimals ?? 0} /></p>
              <p className="mt-1 text-xs text-white/45">{k.hint}</p>
            </TiltCard>
          </StaggerItem>
        ))}
      </Stagger>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="glass p-6 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div><h2 className="font-semibold">Work flow, last 30 days</h2><p className="text-xs text-white/45">Tasks assigned vs completed</p></div>
            <Link href="/analytics" className="text-xs text-brand-200 hover:text-white">Full analytics →</Link>
          </div>
          <TrendChart data={trend(tasks, 30, 15)} />
        </section>
        <section className="glass p-6">
          <h2 className="mb-2 font-semibold">Status mix</h2>
          <StatusDonut
            data={[
              { name: "Completed", value: s.completed },
              { name: "Working", value: s.inProgress },
              { name: "Not started", value: s.notStarted },
              { name: "Rework", value: s.rework },
            ]}
          />
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="glass p-6">
          <div className="mb-4 flex items-center gap-2"><AlertTriangle size={18} className="text-rose-300" /><h2 className="font-semibold">Needs attention</h2><span className="ml-auto rounded-full bg-rose-500/15 px-2 py-0.5 text-xs text-rose-300">{overdue.length} overdue</span></div>
          <ul className="divide-y divide-white/5">
            {overdue.slice(0, 6).map((t) => (
              <li key={t.id}>
                <Link href={`/tasks/${t.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 transition hover:bg-white/[0.03]">
                  <Avatar name={name(t.assigned_to)} size={32} />
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{t.title}</p><p className="text-xs text-white/45">{name(t.assigned_to)} · late by {formatDistanceToNowStrict(new Date(t.deadline))}</p></div>
                  <PriorityTag priority={t.priority} />
                </Link>
              </li>
            ))}
            {!overdue.length && <li className="flex items-center gap-2 py-6 text-sm text-emerald-300"><CheckCircle2 size={16} /> Nothing overdue. Great work.</li>}
          </ul>
        </section>
        <section className="glass p-6">
          <div className="mb-4 flex items-center gap-2"><Clock size={18} className="text-aqua-300" /><h2 className="font-semibold">Coming up</h2></div>
          <ul className="divide-y divide-white/5">
            {dueSoon.map((t) => (
              <li key={t.id}>
                <Link href={`/tasks/${t.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 transition hover:bg-white/[0.03]">
                  <Avatar name={name(t.assigned_to)} size={32} />
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{t.title}</p><p className="text-xs text-white/45">{name(t.assigned_to)} · due in {formatDistanceToNowStrict(new Date(t.deadline))}</p></div>
                  <StatusBadge status={t.status} />
                </Link>
              </li>
            ))}
            {!dueSoon.length && <li className="py-6 text-sm text-white/45">No upcoming deadlines.</li>}
          </ul>
        </section>
      </div>

      {leader && (
        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          <section className="glass p-6">
            <h2 className="mb-4 font-semibold">Top performers, last 90 days</h2>
            <ul className="space-y-3">
              {byEmployee(tasks.filter((t) => inPeriod(t, 90)), people).slice(0, 5).map((r, i) => (
                <li key={r.person.id} className="flex items-center gap-3">
                  <span className="w-5 text-center font-display text-sm text-white/40">{i + 1}</span>
                  <Avatar name={r.person.name} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{r.person.name}</p>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/5"><div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-aqua-400" style={{ width: `${r.completionRate}%` }} /></div>
                  </div>
                  <span className="w-12 text-right text-sm tabular-nums">{r.completionRate}%</span>
                  <span className="w-12 text-right text-xs text-amber-300">★ {r.avgRating || "–"}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="glass p-6">
            <h2 className="mb-2 font-semibold">Departments, last 90 days</h2>
            <DeptBars data={byDepartment(tasks.filter((t) => inPeriod(t, 90)))} />
          </section>
        </div>
      )}
    </div>
  );
}
