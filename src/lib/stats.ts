import type { Employee, Task } from "./types";
import { isOverdue } from "./types";

export type Period = "daily" | "weekly" | "monthly" | "quarterly" | "half-yearly" | "yearly";

export const PERIOD_DAYS: Record<Period, number> = { daily: 1, weekly: 7, monthly: 30, quarterly: 91, "half-yearly": 182, yearly: 365 };

export function inPeriod(t: Task, days: number, now = Date.now()) {
  return new Date(t.created_at).getTime() >= now - days * 86_400_000;
}

export function summarize(tasks: Task[], now = new Date()) {
  const completed = tasks.filter((t) => t.status === "completed");
  const onTime = completed.filter((t) => t.completed_at && t.completed_at <= t.deadline);
  const rated = completed.filter((t) => t.rating != null);
  return {
    total: tasks.length,
    completed: completed.length,
    inProgress: tasks.filter((t) => t.status === "in_progress").length,
    notStarted: tasks.filter((t) => t.status === "not_started").length,
    rework: tasks.filter((t) => t.status === "rework").length,
    overdue: tasks.filter((t) => isOverdue(t, now)).length,
    pending: tasks.filter((t) => t.status !== "completed").length,
    completionRate: tasks.length ? Math.round((completed.length / tasks.length) * 100) : 0,
    onTimeRate: completed.length ? Math.round((onTime.length / completed.length) * 100) : 0,
    avgRating: rated.length ? +(rated.reduce((s, t) => s + (t.rating ?? 0), 0) / rated.length).toFixed(1) : 0,
  };
}

export function byEmployee(tasks: Task[], people: Employee[]) {
  return people
    .map((p) => ({ person: p, ...summarize(tasks.filter((t) => t.assigned_to === p.id)) }))
    .filter((r) => r.total > 0)
    .sort((a, b) => b.completionRate * 10 + b.avgRating - (a.completionRate * 10 + a.avgRating));
}

export function byDepartment(tasks: Task[]) {
  const depts = [...new Set(tasks.map((t) => t.department))];
  return depts.map((d) => ({ department: d, ...summarize(tasks.filter((t) => t.department === d)) })).sort((a, b) => b.total - a.total);
}

/** Buckets tasks over time for trend charts. */
export function trend(tasks: Task[], days: number, buckets = 12, now = Date.now()) {
  const size = (days * 86_400_000) / buckets;
  const start = now - days * 86_400_000;
  return Array.from({ length: buckets }, (_, i) => {
    const a = start + i * size;
    const b = a + size;
    const created = tasks.filter((t) => +new Date(t.created_at) >= a && +new Date(t.created_at) < b).length;
    const done = tasks.filter((t) => t.completed_at && +new Date(t.completed_at) >= a && +new Date(t.completed_at) < b).length;
    const d = new Date(b);
    const label = days <= 14 ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : days <= 120 ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
    return { label, assigned: created, completed: done };
  });
}
