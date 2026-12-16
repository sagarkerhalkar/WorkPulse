import type { Employee, Meeting, Task } from "./types";
import { isOpen, isOverdue } from "./types";

/* Metrics from proposal §08. Completion rate and on-time delivery are measured separately. */

export type Period = "week" | "month" | "quarter" | "half" | "year";
export const PERIODS: { key: Period; label: string; days: number }[] = [
  { key: "week", label: "Weekly", days: 7 },
  { key: "month", label: "Monthly", days: 30 },
  { key: "quarter", label: "Quarterly", days: 91 },
  { key: "half", label: "Half-yearly", days: 182 },
  { key: "year", label: "Yearly", days: 365 },
];

const DAY = 86_400_000;
export const STALE_DAYS = 3;

export const inPeriod = (t: Task, days: number, now = Date.now()) => +new Date(t.created_at) >= now - days * DAY || isOpen(t);
export const isStale = (t: Task, now = Date.now()) =>
  ["acknowledged", "in_progress", "changes_requested"].includes(t.status) && now - +new Date(t.last_activity_at) > STALE_DAYS * DAY;
export const onTime = (t: Task) => Boolean(t.first_submitted_at && t.first_submitted_at <= t.original_deadline);

export function summarize(tasks: Task[], now = Date.now()) {
  const live = tasks.filter((t) => t.status !== "cancelled");
  const closed = live.filter((t) => t.status === "approved");
  const submittedEver = live.filter((t) => t.first_submitted_at);
  const lateOnes = submittedEver.filter((t) => !onTime(t));
  const delays = lateOnes.map((t) => (+new Date(t.first_submitted_at!) - +new Date(t.original_deadline)) / DAY);
  return {
    total: live.length,
    open: live.filter(isOpen).length,
    completed: closed.length,
    overdue: live.filter((t) => isOverdue(t, now)).length,
    underReview: live.filter((t) => t.status === "submitted").length,
    notAcknowledged: live.filter((t) => t.status === "assigned").length,
    blocked: live.filter((t) => t.status === "blocked").length,
    stale: live.filter((t) => isStale(t, now)).length,
    extended: live.filter((t) => t.extension_count >= 2).length,
    critical: live.filter((t) => isOpen(t) && t.priority === "critical").length,
    completionRate: live.length ? Math.round((closed.length / live.length) * 1000) / 10 : 0,
    onTimeRate: submittedEver.length ? Math.round(((submittedEver.length - lateOnes.length) / submittedEver.length) * 100) : 0,
    avgDelayDays: delays.length ? Math.round((delays.reduce((s, d) => s + d, 0) / delays.length) * 10) / 10 : 0,
  };
}
export type Summary = ReturnType<typeof summarize>;

export function byDepartment(tasks: Task[]) {
  const depts = [...new Set(tasks.map((t) => t.department))];
  return depts.map((department) => ({ department, ...summarize(tasks.filter((t) => t.department === department)) })).sort((a, b) => b.total - a.total);
}

export function byPerson(tasks: Task[], people: Employee[]) {
  return people
    .map((person) => ({ person, ...summarize(tasks.filter((t) => t.assignee_id === person.id)) }))
    .filter((r) => r.total > 0)
    .sort((a, b) => b.onTimeRate + b.completionRate - (a.onTimeRate + a.completionRate));
}

export function byMeeting(tasks: Task[], meetings: Meeting[]) {
  return meetings
    .map((meeting) => {
      const items = tasks.filter((t) => t.meeting_id === meeting.id && t.status !== "cancelled");
      return { meeting, items: items.length, done: items.filter((t) => t.status === "approved").length, overdue: items.filter((t) => isOverdue(t)).length };
    })
    .filter((m) => m.items > 0)
    .sort((a, b) => b.meeting.held_at.localeCompare(a.meeting.held_at));
}

/** Monthly (or weekly for short periods) trend: assigned vs closed vs closed on time. */
export function trend(tasks: Task[], days: number, now = Date.now()) {
  const buckets = days <= 14 ? days : days <= 200 ? Math.round(days / 7) : Math.min(12, Math.round(days / 30));
  const size = (days * DAY) / buckets;
  const start = now - days * DAY;
  return Array.from({ length: buckets }, (_, i) => {
    const a = start + i * size;
    const b = a + size;
    const inB = (d: string | null) => d && +new Date(d) >= a && +new Date(d) < b;
    const closed = tasks.filter((t) => t.status === "approved" && inB(t.approved_at));
    const label = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...(days <= 200 ? { day: "numeric", month: "short" } : { month: "short" }) }).format(new Date(b - 1));
    return { label, assigned: tasks.filter((t) => inB(t.created_at)).length, closed: closed.length, onTime: closed.filter(onTime).length };
  });
}

/* ---------------------------------------------------------------- richer analytics */

/** 0–100 "execution health": on-time 35%, completion 30%, not-overdue 20%, recently-updated 15%. */
export function healthScore(s: Summary) {
  const open = Math.max(1, s.open);
  const overdueFree = 100 - Math.min(100, (s.overdue / open) * 100);
  const fresh = 100 - Math.min(100, (s.stale / open) * 100);
  return Math.round(s.onTimeRate * 0.35 + s.completionRate * 0.3 + overdueFree * 0.2 + fresh * 0.15);
}

const ymd = (d: string | number | Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(d));

/** Count per day for the last `days` days (oldest first). */
export function dailyCounts(dates: (string | null)[], days: number, now = Date.now()) {
  const map = new Map<string, number>();
  for (const d of dates) if (d) map.set(ymd(d), (map.get(ymd(d)) ?? 0) + 1);
  return Array.from({ length: days }, (_, i) => {
    const date = ymd(now - (days - 1 - i) * DAY);
    return { date, count: map.get(date) ?? 0 };
  });
}

/** Weekly totals for sparklines (oldest first). */
export function weekly(dates: (string | null)[], weeks = 8, now = Date.now()) {
  return Array.from({ length: weeks }, (_, i) => {
    const a = now - (weeks - i) * 7 * DAY;
    const b = a + 7 * DAY;
    return dates.filter((d) => d && +new Date(d) >= a && +new Date(d) < b).length;
  });
}

/** Weekly on-time % (closed tasks), for trend sparklines. */
export function weeklyOnTime(tasks: Task[], weeks = 8, now = Date.now()) {
  return Array.from({ length: weeks }, (_, i) => {
    const a = now - (weeks - i) * 7 * DAY;
    const b = a + 7 * DAY;
    const sub = tasks.filter((t) => t.first_submitted_at && +new Date(t.first_submitted_at) >= a && +new Date(t.first_submitted_at) < b);
    return sub.length ? Math.round((sub.filter(onTime).length / sub.length) * 100) : 0;
  });
}

/** Team-lead view: everyone with direct or indirect reports, with their team's numbers. */
export function byLead(tasks: Task[], people: Employee[]) {
  const reports = (id: string) => {
    const out = new Set<string>();
    const walk = (m: string) => people.filter((p) => p.manager_id === m).forEach((p) => { if (!out.has(p.id)) { out.add(p.id); walk(p.id); } });
    walk(id);
    return out;
  };
  return people
    .filter((p) => p.active && p.role !== "member")
    .map((lead) => {
      const team = reports(lead.id);
      const tt = tasks.filter((t) => team.has(t.assignee_id));
      return { lead, size: team.size, ...summarize(tt), members: byPerson(tt, people.filter((p) => team.has(p.id))) };
    })
    .filter((r) => r.size > 0 && r.total > 0)
    .sort((a, b) => b.size - a.size);
}

/** How late submissions were: on time, 1–2 days, 3–7 days, over a week. */
export function delayBuckets(tasks: Task[]) {
  const sub = tasks.filter((t) => t.first_submitted_at);
  const late = (t: Task) => (+new Date(t.first_submitted_at!) - +new Date(t.original_deadline)) / DAY;
  return [
    { label: "On time", value: sub.filter((t) => late(t) <= 0).length },
    { label: "1–2 days late", value: sub.filter((t) => late(t) > 0 && late(t) <= 2).length },
    { label: "3–7 days late", value: sub.filter((t) => late(t) > 2 && late(t) <= 7).length },
    { label: "Over a week", value: sub.filter((t) => late(t) > 7).length },
  ];
}
