import "server-only";
import { fmtDate, fmtDateTime } from "./format";
import { appUrl, emailLayout, emailTable, escapeHtml, notify, statTiles } from "./notify";
import { listPeople } from "./people";
import { byDepartment, isStale, STALE_DAYS, summarize } from "./stats";
import { all } from "./store";
import { STATUS_LABEL, daysLate, isOpen, isOverdue, type Employee, type Task } from "./types";

/* =====================================================================
   Escalation engine (proposal §05). Runs every hour; each reminder is sent
   once per task + deadline (dedupe keys), so changing a deadline re-arms it.
   ===================================================================== */

const H = 3_600_000;
const first = (n: string) => n.split(" ")[0];
const link = (t: Task) => `${appUrl()}/tasks/${t.id}`;

export async function runEscalations(now = Date.now()) {
  const [tasks, people] = await Promise.all([all("tasks"), listPeople()]);
  const byId = new Map(people.map((p) => [p.id, p]));
  const supers = people.filter((p) => p.role === "super_admin");
  const counts: Record<string, number> = {};
  const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);

  for (const t of tasks.filter(isOpen)) {
    const owner = byId.get(t.assignee_id);
    if (!owner) continue;
    const key = (k: string) => `${k}:${t.id}:${t.deadline}`;
    const toDeadline = +new Date(t.deadline) - now;
    const late = daysLate(t, now);

    // 1) not acknowledged within 24 hours -> assignee, WhatsApp
    if (t.status === "assigned" && now - +new Date(t.created_at) > 24 * H) {
      await notify(owner, { kind: "ack_reminder", taskId: t.id, subject: `Please acknowledge: ${t.title}`, text: `Hi ${first(owner.name)}, you haven't acknowledged ${t.code} yet. Deadline ${fmtDate(t.deadline)}. ${link(t)}`, whatsappTemplate: { name: "ack_reminder", params: [first(owner.name), t.title, fmtDate(t.deadline)] } }, ["whatsapp"], `ack:${t.id}`);
      bump("ack_reminder");
    }

    if (!isOverdue(t, now) && t.status !== "submitted") {
      // 2) 48 hours before -> WhatsApp + Email; 3) 24 hours before -> WhatsApp
      if (toDeadline > 0 && toDeadline <= 24 * H) {
        await notify(owner, { kind: "due_24h", taskId: t.id, subject: `Due in 24 hours: ${t.title}`, text: `${t.code} is due ${fmtDateTime(t.deadline)}. ${link(t)}`, whatsappTemplate: { name: "deadline_24h", params: [first(owner.name), t.title, fmtDateTime(t.deadline)] } }, ["whatsapp"], key("due24"));
        bump("due_24h");
      } else if (toDeadline > 24 * H && toDeadline <= 48 * H) {
        await notify(owner, { kind: "due_48h", taskId: t.id, subject: `Due in 48 hours: ${t.title}`, text: `${t.code} is due ${fmtDateTime(t.deadline)}. ${link(t)}`, whatsappTemplate: { name: "deadline_48h", params: [first(owner.name), t.title, fmtDateTime(t.deadline)] } }, ["whatsapp", "email"], key("due48"));
        bump("due_48h");
      }
    }

    if (isOverdue(t, now)) {
      // 4) deadline missed -> assignee + CEO's Office (WhatsApp + Email)
      const missed = { kind: "deadline_missed", taskId: t.id, subject: `Deadline missed: ${t.title}`, text: `${t.code} (${owner.name}) passed its deadline ${fmtDateTime(t.deadline)} and is ${STATUS_LABEL[t.status]}. ${link(t)}`, whatsappTemplate: { name: "deadline_missed", params: [t.title, owner.name, fmtDateTime(t.deadline)] } };
      for (const p of [owner, ...supers.filter((s) => s.id !== owner.id)]) await notify(p, missed, ["whatsapp", "email"], key("missed"));
      bump("deadline_missed");
      // 5) overdue by 3 days -> assignee + CEO's Office escalation
      if (late >= 3) {
        const esc = { kind: "overdue_3d", taskId: t.id, subject: `Escalation: ${t.title} is ${late} days overdue`, text: `${t.code} owned by ${owner.name} is ${late} days overdue. Please update the status or explain the delay. ${link(t)}`, whatsappTemplate: { name: "overdue_escalation", params: [t.title, owner.name, String(late)] } };
        for (const p of [owner, ...supers.filter((s) => s.id !== owner.id)]) await notify(p, esc, ["whatsapp", "email"], key("od3"));
        bump("overdue_3d");
      }
      // 6) overdue by 7 days -> CEO's Office + CEO escalation report
      if (late >= 7) {
        for (const p of supers) await notify(p, { kind: "overdue_7d", taskId: t.id, subject: `Escalation report: ${t.title} is ${late} days overdue`, text: `${t.code} owned by ${owner.name} (${t.department}) is ${late} days overdue. Original deadline ${fmtDate(t.original_deadline)}, extensions: ${t.extension_count}. ${link(t)}` }, ["email", "whatsapp"], key("od7"));
        bump("overdue_7d");
      }
    }

    // 7) no progress update for a few days -> nudge the owner (once per stale period)
    if (isStale(t, now)) {
      const period = Math.floor((now - +new Date(t.last_activity_at)) / (STALE_DAYS * 24 * H));
      await notify(owner, { kind: "stale", taskId: t.id, subject: `Progress update needed: ${t.title}`, text: `No update on ${t.code} for ${STALE_DAYS}+ days. Please post progress or report a blocker. ${link(t)}` }, ["whatsapp"], `stale:${t.id}:${period}`);
      bump("stale");
    }
  }
  return counts;
}

/* ------------------------------------------------------------- Monday report (§06) */

function personalReport(p: Employee, tasks: Task[], now: number) {
  const mine = tasks.filter((t) => t.assignee_id === p.id && t.status !== "cancelled");
  const s = summarize(mine, now);
  const urgent = mine.filter((t) => isOverdue(t, now));
  const upcoming = mine.filter((t) => isOpen(t) && !isOverdue(t, now) && +new Date(t.deadline) - now < 14 * 24 * H).sort((a, b) => a.deadline.localeCompare(b.deadline));
  const html = emailLayout(
    `Weekly Task Accountability Report | ${p.name}`,
    `<p>Hi ${escapeHtml(first(p.name))},</p><p>Here is your weekly task performance summary.</p>` +
      statTiles([["Total assigned", s.total], ["Completed", s.completed, "#15803d"], ["Overdue", s.overdue, "#b91c1c"], ["Upcoming", upcoming.length]]) +
      (urgent.length ? `<h3 style="margin:20px 0 4px">Tasks requiring immediate attention</h3>` + emailTable(urgent.map((t) => [escapeHtml(t.title), fmtDate(t.deadline), `<b style="color:#b91c1c">Overdue</b>`]), ["Task", "Deadline", "Status"]) : "") +
      (upcoming.length ? `<h3 style="margin:20px 0 4px">Upcoming deadlines</h3>` + emailTable(upcoming.map((t) => [escapeHtml(t.title), fmtDate(t.deadline)]), ["Task", "Deadline"]) : "") +
      `<p>Please update your task status and submit the relevant deliverables through the dashboard.</p><p>Regards,<br/>CEO's Office | Next Toppers</p>`,
  );
  return { s, urgent, upcoming, html };
}

export async function runWeeklyReport(now = Date.now()) {
  const [tasks, people] = await Promise.all([all("tasks"), listPeople()]);
  const week = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(now));
  let sent = 0;
  for (const p of people) {
    if (p.role === "super_admin") {
      const s = summarize(tasks, now);
      const rows = byDepartment(tasks.filter((t) => isOpen(t) || +new Date(t.created_at) > now - 30 * 24 * H)).map((d) => [escapeHtml(d.department), `${d.completionRate}%`, `${d.onTimeRate}%`, String(d.overdue), String(d.underReview)]);
      const html = emailLayout(
        "Weekly organisation report",
        statTiles([["Open", s.open], ["Overdue", s.overdue, "#b91c1c"], ["Pending approval", s.underReview], ["On-time rate", `${s.onTimeRate}%`]]) +
          emailTable(rows, ["Department", "Completion", "On time", "Overdue", "Awaiting review"]) +
          `<p>Not acknowledged: <b>${s.notAcknowledged}</b> · Blocked: <b>${s.blocked}</b> · No recent update: <b>${s.stale}</b> · Repeated extensions: <b>${s.extended}</b></p>`,
        { label: "Open executive dashboard", path: "/dashboard" },
      );
      await notify(p, { kind: "weekly_org_report", subject: "Weekly organisation report", text: `Open ${s.open}, overdue ${s.overdue}, awaiting approval ${s.underReview}, on-time ${s.onTimeRate}%.`, html }, ["email"], `weekly-org:${week}`);
    } else {
      const r = personalReport(p, tasks, now);
      if (!r.s.total) continue;
      await notify(p, { kind: "weekly_report", subject: `Weekly Task Accountability Report | ${p.name}`, text: `Assigned ${r.s.total}, completed ${r.s.completed}, overdue ${r.s.overdue}, upcoming ${r.upcoming.length}.`, html: r.html }, ["email"], `weekly:${week}`);
    }
    sent++;
  }
  return { sent };
}
