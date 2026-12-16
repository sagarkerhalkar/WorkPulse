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
  const buckets = days <= 31 ? Math.max(4, Math.round(days / 7)) : Math.min(12, Math.round(days / 30));
  const size = (days * DAY) / buckets;
  const start = now - days * DAY;
  return Array.from({ length: buckets }, (_, i) => {
    const a = start + i * size;
    const b = a + size;
    const inB = (d: string | null) => d && +new Date(d) >= a && +new Date(d) < b;
    const closed = tasks.filter((t) => t.status === "approved" && inB(t.approved_at));
    const label = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...(days <= 31 ? { day: "numeric", month: "short" } : { month: "short" }) }).format(new Date(b - 1));
    return { label, assigned: tasks.filter((t) => inB(t.created_at)).length, closed: closed.length, onTime: closed.filter(onTime).length };
  });
}
