import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Empty, PageHeader, StatusBadge } from "@/components/ui";
import { fmtDateTime } from "@/lib/format";
import { isSuper } from "@/lib/permissions";
import { getCurrentUser, listAllPeople } from "@/lib/people";
import { feedUrl } from "@/lib/calfeed";
import { all } from "@/lib/store";
import { visibleTasks } from "@/lib/tasks";
import SyncCard from "./SyncCard";
import { isOpen, isOverdue, type Task } from "@/lib/types";

export const metadata = { title: "Calendar" };
const TZ = "Asia/Kolkata";
const ymd = (d: string | Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(d));

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ m?: string; scope?: string }> }) {
  const sp = await searchParams;
  const me = (await getCurrentUser())!;
  const todayKey = ymd(new Date());
  const [y, mo] = (sp.m && /^\d{4}-\d{2}$/.test(sp.m) ? sp.m : todayKey.slice(0, 7)).split("-").map(Number);
  const scope = sp.scope === "all" ? "all" : sp.scope === "mine" ? "mine" : isSuper(me) ? "all" : "mine";
  const [allTasks, people, meetingsAll, feed] = await Promise.all([visibleTasks(me), listAllPeople(), all("meetings"), feedUrl(me.id)]);
  const meetings = meetingsAll.filter((m) => isSuper(me) || m.attendees.includes(me.id) || m.chair_id === me.id);
  const tasks = allTasks.filter((t) => t.status !== "cancelled" && (scope === "all" || t.assignee_id === me.id));
  const name = (id: string) => people.find((p) => p.id === id)?.name.split(" ")[0] ?? "";
  const monthKey = `${y}-${String(mo).padStart(2, "0")}`;
  const byDay = new Map<string, Task[]>();
  for (const t of tasks) {
    const k = ymd(t.deadline);
    if (k.startsWith(monthKey)) byDay.set(k, [...(byDay.get(k) ?? []), t]);
  }
  const meetDay = new Map<string, typeof meetings>();
  for (const m of meetings) {
    const k = ymd(m.held_at);
    if (k.startsWith(monthKey)) meetDay.set(k, [...(meetDay.get(k) ?? []), m]);
  }
  const hhmm = (d: string) => new Intl.DateTimeFormat("en-IN", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(d));
  const first = new Date(Date.UTC(y, mo - 1, 1));
  const days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Monday first
  const cells = Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => (i - lead >= 0 && i - lead < days ? i - lead + 1 : null));
  const nav = (d: number) => {
    const dt = new Date(Date.UTC(y, mo - 1 + d, 1));
    return `/calendar?m=${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}&scope=${scope}`;
  };
  const title = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(first);
  const agendaKeys = [...new Set([...byDay.keys(), ...meetDay.keys()])].sort();
  const agenda = agendaKeys.map((k) => [k, byDay.get(k) ?? []] as const);
  const chip = (t: Task) => (isOverdue(t) ? "bg-rose-500/20 text-rose-100" : t.status === "approved" ? "bg-emerald-500/15 text-emerald-200" : t.status === "submitted" ? "bg-amber-500/15 text-amber-100" : "bg-brand-500/20 text-brand-100");

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Deadline calendar"
        subtitle="Deadlines and meetings in IST, synced with Google Calendar"
        action={
          <div className="flex items-center gap-2">
            {me.role !== "member" && (
              <div className="flex rounded-xl bg-white/5 p-1 text-sm">
                <Link href={`/calendar?m=${monthKey}&scope=mine`} className={`rounded-lg px-3 py-1 ${scope === "mine" ? "bg-white/10" : "text-white/50"}`}>Mine</Link>
                <Link href={`/calendar?m=${monthKey}&scope=all`} className={`rounded-lg px-3 py-1 ${scope === "all" ? "bg-white/10" : "text-white/50"}`}>{isSuper(me) ? "Everyone" : "My team"}</Link>
              </div>
            )}
          </div>
        }
      />
      <div className="mb-3"><SyncCard url={feed} local={/localhost|127\.0\.0\.1/.test(feed)} /></div>
      <div className="glass p-3 md:p-4">
        <div className="mb-3 flex items-center justify-between">
          <Link href={nav(-1)} aria-label="Previous month" className="grid h-9 w-9 place-items-center rounded-lg hover:bg-white/5"><ChevronLeft size={18} /></Link>
          <h2 className="font-semibold">{title}</h2>
          <Link href={nav(1)} aria-label="Next month" className="grid h-9 w-9 place-items-center rounded-lg hover:bg-white/5"><ChevronRight size={18} /></Link>
        </div>
        {/* grid for tablet/desktop */}
        <div className="hidden md:block">
          <div className="grid grid-cols-7 text-center text-[11px] uppercase tracking-wider text-white/40">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="pb-2">{d}</div>)}</div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((d, i) => {
              const key = d ? `${monthKey}-${String(d).padStart(2, "0")}` : "";
              const list = d ? byDay.get(key) ?? [] : [];
              return (
                <div key={i} className={`min-h-[92px] rounded-lg border p-1.5 ${d ? "border-white/5 bg-white/[0.02]" : "border-transparent"} ${key === todayKey ? "ring-1 ring-brand-400/60" : ""}`}>
                  {d && <p className={`mb-1 text-xs ${key === todayKey ? "font-semibold text-brand-200" : "text-white/45"}`}>{d}</p>}
                  {(meetDay.get(key) ?? []).map((m) => <Link key={m.id} href={`/meetings/${m.id}`} title={m.title} className="mb-0.5 block truncate rounded bg-sky-500/20 px-1.5 py-0.5 text-[11px] text-sky-100">● {hhmm(m.held_at)} {m.title}</Link>)}
                  {list.slice(0, 3).map((t) => <Link key={t.id} href={`/tasks/${t.id}`} title={`${t.code} · ${t.title}`} className={`mb-0.5 block truncate rounded px-1.5 py-0.5 text-[11px] ${chip(t)}`}>{name(t.assignee_id)}: {t.title}</Link>)}
                  {list.length > 3 && <p className="px-1 text-[10px] text-white/40">+{list.length - 3} more</p>}
                </div>
              );
            })}
          </div>
        </div>
        {/* agenda for phones */}
        <div className="md:hidden">
          {agenda.length ? agenda.map(([k, list]) => (
            <div key={k} className="border-t border-white/5 py-2 first:border-0">
              <p className={`mb-1 text-xs font-semibold ${k === todayKey ? "text-brand-200" : "text-white/50"}`}>{new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${k}T00:00:00Z`))}</p>
              {(meetDay.get(k) ?? []).map((m) => <Link key={m.id} href={`/meetings/${m.id}`} className="flex items-center gap-2 py-1.5"><span className="h-2 w-2 shrink-0 rounded-full bg-sky-400" /><span className="min-w-0 flex-1 truncate text-sm">{m.title}<span className="block text-[11px] text-white/40">Meeting · {hhmm(m.held_at)}</span></span></Link>)}
              {list.map((t) => <Link key={t.id} href={`/tasks/${t.id}`} className="flex items-center gap-2 py-1.5"><span className="min-w-0 flex-1 truncate text-sm">{t.title}<span className="block text-[11px] text-white/40">{name(t.assignee_id)} · {fmtDateTime(t.deadline)}</span></span><StatusBadge status={t.status} overdue={isOverdue(t)} /></Link>)}
            </div>
          )) : <Empty>No deadlines this month.</Empty>}
        </div>
        <p className="mt-3 flex flex-wrap gap-x-4 text-[11px] text-white/35"><span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-sky-400" />Meetings</span><span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-brand-400" />Deadlines</span><span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-rose-400" />Overdue</span></p>
        <p className="mt-1 text-[11px] text-white/35">{tasks.filter((t) => isOpen(t) && ymd(t.deadline).startsWith(monthKey)).length} open deadlines this month</p>
      </div>
    </div>
  );
}
