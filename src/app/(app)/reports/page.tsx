import { Download, Printer } from "lucide-react";
import Link from "next/link";
import { DeptBars, StatusDonut, TrendChart } from "@/components/Charts";
import { Avatar, Empty, PageHeader, Progress, Tabs } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { getCurrentUser, listAllPeople } from "@/lib/people";
import { byDepartment, byMeeting, byPerson, inPeriod, PERIODS, summarize, trend } from "@/lib/stats";
import { all } from "@/lib/store";
import { visibleTasks } from "@/lib/tasks";
import PrintButton from "./PrintButton";

export const metadata = { title: "Reports" };

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const sp = await searchParams;
  const period = PERIODS.find((p) => p.key === sp.period) ?? PERIODS[1];
  const me = (await getCurrentUser())!;
  const [allTasks, people, meetings] = await Promise.all([visibleTasks(me), listAllPeople(), all("meetings")]);
  const tasks = allTasks.filter((t) => inPeriod(t, period.days));
  const s = summarize(tasks);
  const tiles: [string, string | number, string?][] = [
    ["Assigned", s.total], ["Completed", s.completed, "text-emerald-300"], ["Pending", s.open], ["Overdue", s.overdue, s.overdue ? "text-rose-300" : ""],
    ["Completion rate", `${s.completionRate}%`], ["On-time delivery", `${s.onTimeRate}%`], ["Avg delay", `${s.avgDelayDays}d`], ["Pending approval", s.underReview],
    ["No recent update", s.stale], ["Repeated extensions", s.extended], ["Critical open", s.critical, s.critical ? "text-rose-300" : ""], ["Blocked", s.blocked],
  ];
  const people_ = byPerson(tasks, people);
  const mtgs = byMeeting(tasks, meetings);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Reports"
        subtitle={`${period.label} view · tasks created in the last ${period.days} days plus everything still open`}
        action={
          <div className="no-print flex flex-wrap gap-2">
            <a href="/api/export?type=tasks" className="btn-ghost py-2"><Download size={15} /> Tasks CSV</a>
            <a href="/api/export?type=people" className="btn-ghost py-2"><Download size={15} /> People CSV</a>
            <PrintButton><Printer size={15} /> PDF</PrintButton>
          </div>
        }
      />
      <div className="no-print no-scrollbar -mx-1 mb-4 flex gap-1 overflow-x-auto px-1">
        {PERIODS.map((p) => <Link key={p.key} href={`/reports?period=${p.key}`} className={`shrink-0 rounded-lg px-3 py-1.5 text-sm ${p.key === period.key ? "bg-white/10 text-white" : "text-white/50 hover:text-white"}`}>{p.label}</Link>)}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-6">
        {tiles.map(([k, v, tone]) => <div key={k} className="glass p-3"><p className="truncate text-[11px] text-white/45">{k}</p><p className={`mt-0.5 font-display text-xl font-semibold ${tone ?? ""}`}>{v}</p></div>)}
      </div>
      <section className="glass mt-4 min-w-0 p-4 md:p-5">
        <Tabs
          tabs={[
            {
              key: "trend", label: "Trend",
              content: (
                <div className="grid gap-4 lg:grid-cols-3">
                  <div className="lg:col-span-2"><TrendChart data={trend(allTasks, period.days)} /></div>
                  <StatusDonut data={[{ name: "Closed", value: s.completed }, { name: "In progress", value: tasks.filter((t) => ["in_progress", "acknowledged"].includes(t.status)).length }, { name: "Not acknowledged", value: s.notAcknowledged }, { name: "Under review", value: s.underReview }, { name: "Overdue", value: s.overdue }]} />
                </div>
              ),
            },
            { key: "dept", label: "Departments", content: <DeptBars data={byDepartment(tasks)} /> },
            {
              key: "people", label: "People", count: people_.length,
              content: people_.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead className="text-left text-[11px] uppercase tracking-wider text-white/40"><tr>{["Person", "Assigned", "Completion", "On time", "Avg delay", "Overdue", "Ext. ×2+"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
                    <tbody>
                      {people_.map((r) => (
                        <tr key={r.person.id} className="border-t border-white/5">
                          <td className="px-3 py-2"><Link href={`/tasks?person=${r.person.id}&view=all`} className="flex items-center gap-2 hover:text-brand-200"><Avatar name={r.person.name} size={24} /><span><span className="block">{r.person.name}</span><span className="text-[11px] text-white/40">{r.person.department}</span></span></Link></td>
                          <td className="px-3 py-2 tabular-nums">{r.total}</td>
                          <td className="px-3 py-2"><div className="flex items-center gap-2"><Progress value={r.completionRate} className="w-16" /><span className="tabular-nums">{Math.round(r.completionRate)}%</span></div></td>
                          <td className={`px-3 py-2 tabular-nums ${r.onTimeRate < 60 ? "text-rose-300" : ""}`}>{r.onTimeRate}%</td>
                          <td className="px-3 py-2 tabular-nums">{r.avgDelayDays ? `${r.avgDelayDays}d` : "–"}</td>
                          <td className={`px-3 py-2 tabular-nums ${r.overdue ? "text-rose-300" : ""}`}>{r.overdue}</td>
                          <td className="px-3 py-2 tabular-nums">{r.extended}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <Empty>No data for this period.</Empty>,
            },
            {
              key: "meetings", label: "Meetings", count: mtgs.length,
              content: mtgs.length ? (
                <ul className="divide-y divide-white/5">{mtgs.map((m) => <li key={m.meeting.id}><Link href={`/meetings/${m.meeting.id}`} className="flex items-center gap-3 py-2.5 hover:text-brand-200"><span className="min-w-0 flex-1"><span className="block truncate text-sm">{m.meeting.title}</span><span className="text-[11px] text-white/40">{fmtDate(m.meeting.held_at)}</span></span><Progress value={(m.done / m.items) * 100} className="w-24" /><span className="w-16 text-right text-xs tabular-nums text-white/60">{m.done}/{m.items}</span>{m.overdue > 0 && <span className="text-xs text-rose-300">{m.overdue} late</span>}</Link></li>)}</ul>
              ) : <Empty>No meeting action items in this period.</Empty>,
            },
          ]}
        />
      </section>
    </div>
  );
}
