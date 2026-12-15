import Link from "next/link";
import { DeptBars, StatusDonut, TrendChart } from "@/components/Charts";
import { AnimatedNumber, Avatar, PageHeader } from "@/components/ui";
import { getCurrentUser, listEmployees, listVisibleTasks } from "@/lib/repo";
import { PERIOD_DAYS, byDepartment, byEmployee, inPeriod, summarize, trend, type Period } from "@/lib/stats";

export const metadata = { title: "Analytics" };

const PERIODS: Period[] = ["daily", "weekly", "monthly", "quarterly", "half-yearly", "yearly"];

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ period?: string; dept?: string }> }) {
  const sp = await searchParams;
  const period = (PERIODS.includes(sp.period as Period) ? sp.period : "quarterly") as Period;
  const days = PERIOD_DAYS[period];
  const me = (await getCurrentUser())!;
  const [all, people] = await Promise.all([listVisibleTasks(me), listEmployees()]);
  const tasks = all.filter((t) => inPeriod(t, days) && (!sp.dept || t.department === sp.dept));
  const s = summarize(tasks);
  const depts = [...new Set(all.map((t) => t.department))].sort();
  const href = (p: Partial<{ period: string; dept: string }>) => `/analytics?${new URLSearchParams({ period, ...(sp.dept ? { dept: sp.dept } : {}), ...p }).toString()}`;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Analytics" subtitle="Performance by person, department and period." />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1 rounded-xl bg-white/[0.04] p-1">
          {PERIODS.map((p) => (
            <Link key={p} href={href({ period: p })} className={`rounded-lg px-3 py-1.5 text-sm capitalize transition ${p === period ? "bg-white/10 text-white" : "text-white/50 hover:text-white"}`}>{p}</Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-1">
          <Link href={`/analytics?period=${period}`} className={`rounded-full px-3 py-1 text-xs ${!sp.dept ? "bg-brand-500/20 text-brand-200" : "bg-white/5 text-white/55"}`}>All departments</Link>
          {depts.map((d) => (
            <Link key={d} href={href({ dept: d })} className={`rounded-full px-3 py-1 text-xs ${sp.dept === d ? "bg-brand-500/20 text-brand-200" : "bg-white/5 text-white/55"}`}>{d}</Link>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {[["Assigned", s.total, ""], ["Completed", s.completed, ""], ["Pending", s.pending, ""], ["Overdue", s.overdue, ""], ["On time", s.onTimeRate, "%"], ["Quality", s.avgRating, "/5"]].map(([k, v, suf]) => (
          <div key={String(k)} className="glass p-4">
            <p className="text-xs text-white/45">{k}</p>
            <p className="mt-1 font-display text-3xl font-semibold"><AnimatedNumber value={Number(v)} suffix={String(suf)} decimals={k === "Quality" ? 1 : 0} /></p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="glass p-6 xl:col-span-2">
          <h2 className="mb-4 font-semibold capitalize">{period} trend</h2>
          <TrendChart data={trend(all.filter((t) => !sp.dept || t.department === sp.dept), Math.max(days, 7), days <= 7 ? 7 : 12)} />
        </section>
        <section className="glass p-6">
          <h2 className="mb-2 font-semibold">Status mix</h2>
          <StatusDonut data={[{ name: "Completed", value: s.completed }, { name: "Working", value: s.inProgress }, { name: "Not started", value: s.notStarted }, { name: "Rework", value: s.rework }]} />
        </section>
      </div>

      {!sp.dept && (
        <section className="glass mt-6 p-6">
          <h2 className="mb-2 font-semibold">By department</h2>
          <DeptBars data={byDepartment(tasks)} />
        </section>
      )}

      <section className="glass mt-6 overflow-hidden">
        <h2 className="p-6 pb-2 font-semibold">By employee</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-white/40">
              <tr>{["Person", "Assigned", "Completed", "Completion", "On time", "Overdue", "Quality"].map((h) => <th key={h} className="px-6 py-3 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {byEmployee(tasks, people).map((r) => (
                <tr key={r.person.id} className="border-t border-white/5 hover:bg-white/[0.03]">
                  <td className="px-6 py-3"><span className="flex items-center gap-2.5"><Avatar name={r.person.name} size={28} /><span><span className="block font-medium">{r.person.name}</span><span className="text-xs text-white/40">{r.person.department}</span></span></span></td>
                  <td className="px-6 py-3 tabular-nums">{r.total}</td>
                  <td className="px-6 py-3 tabular-nums">{r.completed}</td>
                  <td className="px-6 py-3"><div className="flex items-center gap-2"><div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/5"><div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-aqua-400" style={{ width: `${r.completionRate}%` }} /></div><span className="tabular-nums">{r.completionRate}%</span></div></td>
                  <td className="px-6 py-3 tabular-nums">{r.onTimeRate}%</td>
                  <td className={`px-6 py-3 tabular-nums ${r.overdue ? "text-rose-300" : ""}`}>{r.overdue}</td>
                  <td className="px-6 py-3 text-amber-300">{r.avgRating ? `★ ${r.avgRating}` : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
