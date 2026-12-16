import { AlertTriangle, Download, Printer, Users } from "lucide-react";
import Link from "next/link";
import { StatusDonut, TrendChart } from "@/components/Charts";
import { TaskRow } from "@/components/TaskCard";
import { Avatar, Empty, PageHeader, Progress, Tabs } from "@/components/ui";
import {Bars3D, Gauge, HeatGrid, Podium, PulseOrb, RankBars, Sparkline } from "@/components/viz";
import { toneFor } from "@/lib/tone";
import { fmtDate } from "@/lib/format";
import { isSuper } from "@/lib/permissions";
import { getCurrentUser, listAllPeople } from "@/lib/people";
import { byDepartment, byLead, byMeeting, byPerson, dailyCounts, delayBuckets, healthScore, inPeriod, isStale, PERIODS, summarize, trend, weekly } from "@/lib/stats";
import { all } from "@/lib/store";
import { visibleTasks } from "@/lib/tasks";
import { isOpen } from "@/lib/types";
import { toCards } from "@/lib/view";
import PrintButton from "./PrintButton";

export const metadata = { title: "Reports" };

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ period?: string; tab?: string }> }) {
  const sp = await searchParams;
  const period = PERIODS.find((p) => p.key === sp.period) ?? PERIODS[2];
  const me = (await getCurrentUser())!;
  const [allTasks, people, meetings] = await Promise.all([visibleTasks(me), listAllPeople(), all("meetings")]);
  const tasks = allTasks.filter((t) => inPeriod(t, period.days));
  const s = summarize(tasks);
  const score = healthScore(s);
  const persons = byPerson(tasks, people);
  const ranked = persons.filter((r) => r.total >= 3).sort((a, b) => b.onTimeRate * 0.6 + b.completionRate * 0.4 - (a.onTimeRate * 0.6 + a.completionRate * 0.4));
  const leads = byLead(tasks, people);
  const depts = byDepartment(tasks).filter((d) => d.total > 0);
  const mtgs = byMeeting(tasks, meetings);
  const delays = delayBuckets(tasks);
  const risky = tasks.filter((t) => isOpen(t) && (t.priority === "critical" || isStale(t) || t.extension_count >= 2));
  const riskCards = new Map((await toCards(risky)).map((c) => [c.id, c]));
  const heat = dailyCounts(allTasks.map((t) => t.approved_at), 84);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Reports & analytics"
        subtitle={`${period.label} · tasks created in the last ${period.days} days plus everything still open`}
        action={
          <div className="no-print flex flex-wrap gap-2">
            <a href="/api/export?type=tasks" className="btn-ghost py-2"><Download size={15} /> Tasks</a>
            <a href="/api/export?type=people" className="btn-ghost py-2"><Download size={15} /> People</a>
            <a href="/api/export?type=departments" className="btn-ghost py-2"><Download size={15} /> Departments</a>
            <PrintButton><Printer size={15} /> PDF</PrintButton>
          </div>
        }
      />
      <div className="no-print no-scrollbar -mx-1 mb-4 flex gap-1 overflow-x-auto px-1">
        {PERIODS.map((p) => <Link key={p.key} href={`/reports?period=${p.key}`} className={`shrink-0 rounded-lg px-3 py-1.5 text-sm ${p.key === period.key ? "bg-white/10 text-white" : "text-white/50 hover:text-white"}`}>{p.label}</Link>)}
      </div>

      {/* Headline band: 3D health + gauges */}
      <section className="glass relative overflow-hidden p-4 md:p-6">
        <div aria-hidden className="absolute inset-0 grid-bg opacity-30" />
        <div className="relative grid items-center gap-6 lg:grid-cols-[260px_1fr]">
          <PulseOrb score={score} label="Execution health" sub={`${s.total} tasks · ${period.label.toLowerCase()}`} />
          <div className="grid grid-cols-2 justify-items-center gap-4 sm:grid-cols-4">
            <Gauge value={s.completionRate} label="Completion" sub={`${s.completed}/${s.total} closed`} decimals={1} />
            <Gauge value={s.onTimeRate} label="On-time delivery" sub="vs original deadline" />
            <Gauge value={s.open ? 100 - Math.min(100, (s.overdue / s.open) * 100) : 100} label="Not overdue" sub={`${s.overdue} overdue`} />
            <Gauge value={s.open ? 100 - Math.min(100, (s.stale / s.open) * 100) : 100} label="Kept updated" sub={`${s.stale} without updates`} />
          </div>
        </div>
      </section>

      <section className="glass mt-4 min-w-0 p-4 md:p-5">
        <Tabs
          initial={sp.tab}
          tabs={[
            {
              key: "overview", label: "Overview",
              content: (
                <div className="grid gap-5 lg:grid-cols-3">
                  <div className="min-w-0 lg:col-span-2"><h3 className="mb-1 text-sm font-semibold">Assigned vs closed vs on time</h3><TrendChart data={trend(allTasks, period.days)} /></div>
                  <div><h3 className="mb-1 text-sm font-semibold">Where work stands</h3><StatusDonut data={[{ name: "Closed", value: s.completed }, { name: "In progress", value: tasks.filter((t) => ["in_progress", "acknowledged"].includes(t.status)).length }, { name: "Not acknowledged", value: s.notAcknowledged }, { name: "Under review", value: s.underReview }, { name: "Overdue", value: s.overdue }]} /></div>
                  <div className="min-w-0 lg:col-span-2"><h3 className="mb-2 text-sm font-semibold">Tasks closed per day · last 12 weeks</h3><HeatGrid days={heat} /></div>
                  <div><h3 className="mb-2 text-sm font-semibold">How late was work submitted?</h3><RankBars suffix="" rows={delays.map((d, i) => { const pct = Math.round((d.value / Math.max(1, delays.reduce((a, b) => a + b.value, 0))) * 100); return { label: d.label, value: d.value, pct, sub: `${pct}%`, tone: i === 0 ? "good" : i === 1 ? "warn" : "bad" }; })} /></div>
                </div>
              ),
            },
            {
              key: "people", label: "People", count: persons.length,
              content: persons.length ? (
                <div>
                  {ranked.length >= 3 && <><h3 className="text-center text-sm font-semibold">Top performers · on time and complete</h3><Podium top={ranked.slice(0, 3).map((r) => ({ name: r.person.name, score: `${r.onTimeRate}% on time`, sub: r.person.department }))} /></>}
                  <ul className="mt-6 divide-y divide-white/5">
                    {persons.map((r) => (
                      <li key={r.person.id}>
                        <Link href={`/reports/person/${r.person.id}`} className="grid grid-cols-[1fr_auto] items-center gap-3 py-3 hover:bg-white/[0.02] sm:grid-cols-[minmax(0,1.4fr)_1fr_110px_90px]">
                          <span className="flex min-w-0 items-center gap-2.5"><Avatar name={r.person.name} size={34} /><span className="min-w-0"><span className="block truncate text-sm font-medium">{r.person.name}</span><span className="block truncate text-[11px] text-white/40">{r.person.title} · {r.person.department}</span></span></span>
                          <span className="hidden sm:block"><span className="flex justify-between text-[11px] text-white/50"><span>Completion {Math.round(r.completionRate)}%</span><span>{r.completed}/{r.total}</span></span><Progress value={r.completionRate} className="mt-1" /></span>
                          <span className="hidden sm:block"><Sparkline data={weekly(tasks.filter((t) => t.assignee_id === r.person.id).map((t) => t.approved_at))} tone={toneFor(r.onTimeRate)} height={28} /></span>
                          <span className="text-right"><span className={`block font-display text-lg font-semibold ${r.onTimeRate < 55 ? "text-rose-300" : r.onTimeRate < 75 ? "text-amber-200" : "text-emerald-300"}`}>{r.onTimeRate}%</span><span className="text-[10px] text-white/40">on time{r.overdue ? ` · ${r.overdue} late` : ""}</span></span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : <Empty>No data for this period.</Empty>,
            },
            {
              key: "leads", label: "Team leads", count: leads.length,
              content: leads.length ? (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {leads.map((l) => (
                    <div key={l.lead.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                      <div className="flex items-center gap-3"><Avatar name={l.lead.name} size={38} /><div className="min-w-0 flex-1"><p className="truncate font-medium">{l.lead.name}</p><p className="truncate text-xs text-white/45">{l.lead.title}</p></div><span className="flex items-center gap-1 rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-white/60"><Users size={11} />{l.size}</span></div>
                      <div className="mt-3 flex justify-around"><Gauge value={l.completionRate} label="Team completion" size={88} decimals={0} /><Gauge value={l.onTimeRate} label="Team on time" size={88} /></div>
                      <div className="mt-3"><RankBars rows={l.members.slice(0, 4).map((m) => ({ label: m.person.name, value: m.onTimeRate, sub: `${m.overdue} late`, href: `/reports/person/${m.person.id}` }))} /></div>
                      {l.overdue > 0 && <p className="mt-2 flex items-center gap-1 text-xs text-rose-300"><AlertTriangle size={12} /> {l.overdue} overdue in this team</p>}
                    </div>
                  ))}
                </div>
              ) : <Empty>No teams with tasks in this period.</Empty>,
            },
            {
              key: "depts", label: "Departments", count: depts.length,
              content: (
                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="min-w-0"><h3 className="text-sm font-semibold">Completion rate</h3><Bars3D height={160} items={depts.map((d) => ({ label: d.department, value: d.completionRate, sub: `${d.completed}/${d.total}` }))} /></div>
                  <div className="min-w-0"><h3 className="text-sm font-semibold">On-time delivery</h3><Bars3D height={160} items={depts.map((d) => ({ label: d.department, value: d.onTimeRate, sub: d.avgDelayDays ? `avg ${d.avgDelayDays}d late` : "—" }))} /></div>
                </div>
              ),
            },
            {
              key: "meetings", label: "Meetings", count: mtgs.length,
              content: mtgs.length ? (
                <ul className="divide-y divide-white/5">{mtgs.map((m) => <li key={m.meeting.id}><Link href={`/meetings/${m.meeting.id}`} className="flex items-center gap-3 py-2.5 hover:text-brand-200"><span className="min-w-0 flex-1"><span className="block truncate text-sm">{m.meeting.title}</span><span className="text-[11px] text-white/40">{fmtDate(m.meeting.held_at)}</span></span><Progress value={(m.done / m.items) * 100} className="w-24 sm:w-40" /><span className="w-14 text-right text-xs tabular-nums text-white/60">{m.done}/{m.items}</span>{m.overdue > 0 && <span className="text-xs text-rose-300">{m.overdue} late</span>}</Link></li>)}</ul>
              ) : <Empty>No meeting action items in this period.</Empty>,
            },
            {
              key: "risk", label: "Risk", count: risky.length,
              content: risky.length ? (
                <div>
                  <p className="mb-2 text-xs text-white/45">Open tasks that are critical, have gone 3+ days without an update, or were extended twice or more.</p>
                  <div className="divide-y divide-white/5">{risky.slice(0, 12).map((t) => <TaskRow key={t.id} t={riskCards.get(t.id)!} />)}</div>
                </div>
              ) : <Empty>No risky tasks right now.</Empty>,
            },
          ]}
        />
      </section>
      {!isSuper(me) && <p className="mt-3 text-[11px] text-white/35">You see reports for your own work and your team&apos;s.</p>}
    </div>
  );
}
