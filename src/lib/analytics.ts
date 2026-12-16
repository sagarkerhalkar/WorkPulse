import type { Activity, Employee, Task } from "./types";
import { isOpen, isOverdue } from "./types";
import { onTime, summarize } from "./stats";

/* Rich analytics for the executive overview and reports. Pure functions: easy to test. */

const DAY = 86_400_000;
const WEEK = 7 * DAY;
const live = (t: Task) => t.status !== "cancelled";

/** Organisation health 0–100: on-time delivery, completion, and how much open work is overdue. */
export function healthScore(tasks: Task[], now = Date.now()) {
  const s = summarize(tasks, now);
  const overdueShare = s.open ? Math.min(1, s.overdue / s.open) : 0;
  const score = Math.round(0.4 * s.onTimeRate + 0.35 * s.completionRate + 0.25 * (100 - overdueShare * 100));
  const label = score >= 80 ? "Excellent" : score >= 65 ? "Healthy" : score >= 50 ? "Needs attention" : "At risk";
  return { score, label };
}

/** Weekly series for sparklines (oldest → newest). */
export function weekly(tasks: Task[], weeks = 10, now = Date.now()) {
  return Array.from({ length: weeks }, (_, i) => {
    const end = now - (weeks - 1 - i) * WEEK;
    const start = end - WEEK;
    const inW = (d: string | null) => Boolean(d && +new Date(d) >= start && +new Date(d) < end);
    const closed = tasks.filter((t) => t.status === "approved" && inW(t.approved_at));
    const submitted = tasks.filter((t) => inW(t.first_submitted_at));
    const openAtEnd = tasks.filter((t) => live(t) && +new Date(t.created_at) < end && !(t.approved_at && +new Date(t.approved_at) < end));
    const overdueAtEnd = openAtEnd.filter((t) => +new Date(t.deadline) < end && !(t.first_submitted_at && +new Date(t.first_submitted_at) < end));
    return {
      label: new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" }).format(new Date(end - 1)),
      assigned: tasks.filter((t) => inW(t.created_at)).length,
      closed: closed.length,
      onTimeRate: submitted.length ? Math.round((submitted.filter(onTime).length / submitted.length) * 100) : 0,
      open: openAtEnd.length,
      overdue: overdueAtEnd.length,
    };
  });
}

/** Last 30 days vs the 30 days before. */
export function deltas(tasks: Task[], now = Date.now()) {
  const win = (from: number, to: number) => {
    const sub = tasks.filter((t) => t.first_submitted_at && +new Date(t.first_submitted_at) >= from && +new Date(t.first_submitted_at) < to);
    const closed = tasks.filter((t) => t.approved_at && +new Date(t.approved_at) >= from && +new Date(t.approved_at) < to).length;
    const assigned = tasks.filter((t) => +new Date(t.created_at) >= from && +new Date(t.created_at) < to).length;
    return { closed, assigned, onTime: sub.length ? Math.round((sub.filter(onTime).length / sub.length) * 100) : 0 };
  };
  const cur = win(now - 30 * DAY, now);
  const prev = win(now - 60 * DAY, now - 30 * DAY);
  const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : a ? 100 : 0);
  return { cur, prev, closedDelta: pct(cur.closed, prev.closed), assignedDelta: pct(cur.assigned, prev.assigned), onTimeDelta: cur.onTime - prev.onTime };
}

/** Lifecycle funnel for work created in the period. */
export function funnel(tasks: Task[]) {
  const t = tasks.filter(live);
  return [
    { stage: "Assigned", value: t.length },
    { stage: "Acknowledged", value: t.filter((x) => x.acknowledged_at).length },
    { stage: "Started", value: t.filter((x) => x.started_at).length },
    { stage: "Submitted", value: t.filter((x) => x.first_submitted_at).length },
    { stage: "Approved", value: t.filter((x) => x.status === "approved").length },
  ];
}

/** Activity per day for a GitHub-style heatmap (last N weeks, Monday-first columns). */
export function heatmap(activity: Activity[], weeks = 16, now = Date.now()) {
  const key = (d: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(d));
  const counts = new Map<string, number>();
  for (const a of activity) counts.set(key(+new Date(a.at)), (counts.get(key(+new Date(a.at))) ?? 0) + 1);
  const today = new Date(key(now) + "T00:00:00Z");
  const dow = (today.getUTCDay() + 6) % 7;
  const start = +today - (weeks * 7 - 1 - (6 - dow)) * DAY;
  const days = Array.from({ length: weeks * 7 }, (_, i) => {
    const d = start + i * DAY;
    const k = new Date(d).toISOString().slice(0, 10);
    return { date: k, count: d > +today ? -1 : counts.get(k) ?? 0 };
  });
  const max = Math.max(1, ...days.map((d) => d.count));
  return { days, max, total: days.reduce((s, d) => s + Math.max(0, d.count), 0) };
}

/** How late open overdue work is, and how soon the rest is due. */
export function aging(tasks: Task[], now = Date.now()) {
  const open = tasks.filter((t) => isOpen(t) && t.status !== "submitted");
  const late = (lo: number, hi: number) => open.filter((t) => isOverdue(t, now) && (now - +new Date(t.deadline)) / DAY >= lo && (now - +new Date(t.deadline)) / DAY < hi).length;
  const due = (lo: number, hi: number) => open.filter((t) => !isOverdue(t, now) && (+new Date(t.deadline) - now) / DAY >= lo && (+new Date(t.deadline) - now) / DAY < hi).length;
  return [
    { bucket: "14+ days late", value: late(14, 1e9), tone: "late" },
    { bucket: "7–14 days late", value: late(7, 14), tone: "late" },
    { bucket: "3–7 days late", value: late(3, 7), tone: "late" },
    { bucket: "< 3 days late", value: late(0, 3), tone: "late" },
    { bucket: "Due in 48h", value: due(0, 2), tone: "soon" },
    { bucket: "Due this week", value: due(2, 7), tone: "ok" },
    { bucket: "Later", value: due(7, 1e9), tone: "ok" },
  ];
}

/** Open work per person split by state (workload). */
export function workload(tasks: Task[], people: Employee[], now = Date.now()) {
  return people
    .map((p) => {
      const mine = tasks.filter((t) => t.assignee_id === p.id && isOpen(t));
      return {
        name: p.name.split(" ")[0],
        full: p.name,
        overdue: mine.filter((t) => isOverdue(t, now)).length,
        review: mine.filter((t) => t.status === "submitted").length,
        progress: mine.filter((t) => !isOverdue(t, now) && ["in_progress", "changes_requested", "blocked", "on_hold"].includes(t.status)).length,
        waiting: mine.filter((t) => !isOverdue(t, now) && ["assigned", "acknowledged"].includes(t.status)).length,
        total: mine.length,
      };
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total);
}

/** Department scorecard for the 3D skyline and radar. */
export function departmentScores(tasks: Task[], now = Date.now()) {
  const depts = [...new Set(tasks.map((t) => t.department))];
  return depts
    .map((department) => {
      const mine = tasks.filter((t) => t.department === department && live(t));
      const s = summarize(mine, now);
      const acked = mine.filter((t) => t.acknowledged_at);
      const fastAck = acked.filter((t) => +new Date(t.acknowledged_at!) - +new Date(t.created_at) <= DAY).length;
      const cycles = mine.filter((t) => t.approved_at).map((t) => (+new Date(t.approved_at!) - +new Date(t.created_at)) / DAY);
      const avgCycle = cycles.length ? cycles.reduce((a, b) => a + b, 0) / cycles.length : 0;
      return {
        department,
        short: department.replace("Creative & Production", "Creative").replace("Humanities & Science", "Humanities").replace("Commerce & CUET", "Commerce").replace("Support & Tech", "Support").replace("CEO's Office", "CEO Office"),
        total: s.total,
        open: s.open,
        overdue: s.overdue,
        completion: Math.round(s.completionRate),
        onTime: s.onTimeRate,
        ackSpeed: acked.length ? Math.round((fastAck / acked.length) * 100) : 0,
        speed: avgCycle ? Math.max(0, Math.min(100, Math.round(100 - (avgCycle - 3) * 8))) : 0,
        avgDelay: s.avgDelayDays,
      };
    })
    .filter((d) => d.total > 0)
    .sort((a, b) => b.total - a.total);
}

export const priorityMix = (tasks: Task[]) =>
  (["critical", "high", "medium", "low"] as const).map((p) => ({ name: p[0].toUpperCase() + p.slice(1), value: tasks.filter((t) => isOpen(t) && t.priority === p).length }));
