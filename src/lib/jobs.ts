import "server-only";
import { format } from "date-fns";
import { appUrl, emailLayout, emailTable, escapeHtml, notify, type Message } from "./notify";
import { listAllTasks, listEmployees, reportsOf } from "./repo";
import { byEmployee, summarize } from "./stats";
import { PRIORITY_LABEL, STATUS_LABEL, isOverdue, type Employee, type Task } from "./types";

const fmt = (iso: string) => format(new Date(iso), "d MMM, h:mm a");
const link = (t: Task) => `${appUrl()}/tasks/${t.id}`;

/* --------------------------------------------------------- event messages */

export function taskAssignedMessage(t: Task, by: Employee, to: Employee): Message {
  return {
    kind: "task_assigned",
    subject: `New task from ${by.name}: ${t.title}`,
    text: `Hi ${to.name.split(" ")[0]}, ${by.name} assigned you a task.\n\n• ${t.title}\n• Priority: ${PRIORITY_LABEL[t.priority]}\n• Deadline: ${fmt(t.deadline)}\n\nOpen: ${link(t)}`,
    html: emailLayout(
      "You have a new task",
      `<p>Hi ${escapeHtml(to.name.split(" ")[0])},</p><p><b>${escapeHtml(by.name)}</b> assigned you a task.</p>` +
        emailTable([[escapeHtml(t.title), PRIORITY_LABEL[t.priority], fmt(t.deadline)]], ["Task", "Priority", "Deadline"]) +
        (t.description ? `<p style="color:#4a5072">${escapeHtml(t.description)}</p>` : ""),
    ),
    whatsappTemplate: { name: "task_assigned", params: [to.name.split(" ")[0], by.name, t.title, fmt(t.deadline)] },
  };
}

export function taskCompletedMessage(t: Task, doer: Employee): Message {
  return {
    kind: "task_completed",
    subject: `Completed: ${t.title}`,
    text: `${doer.name} marked "${t.title}" as completed. Review the proof and rate the work: ${link(t)}`,
    whatsappTemplate: { name: "task_completed", params: [doer.name, t.title] },
  };
}

export function reworkMessage(t: Task, reviewer: Employee, note: string): Message {
  return {
    kind: "rework",
    subject: `Rework needed: ${t.title}`,
    text: `${reviewer.name} sent "${t.title}" back for rework.${note ? `\nNote: ${note}` : ""}\n${link(t)}`,
    whatsappTemplate: { name: "task_rework", params: [reviewer.name, t.title] },
  };
}

/* ------------------------------------------------------------ scheduled jobs */

/** Morning: every employee gets their own pending list. */
export async function runDailyEmployeeSummary() {
  const [tasks, people] = await Promise.all([listAllTasks(), listEmployees()]);
  let sent = 0;
  for (const p of people) {
    const mine = tasks.filter((t) => t.assigned_to === p.id && t.status !== "completed").sort((a, b) => a.deadline.localeCompare(b.deadline));
    if (!mine.length) continue;
    const overdue = mine.filter((t) => isOverdue(t));
    const lines = mine.slice(0, 10).map((t) => `• ${t.title} (${STATUS_LABEL[t.status]}, due ${fmt(t.deadline)})${isOverdue(t) ? " OVERDUE" : ""}`);
    await notify(p, {
      kind: "daily_summary",
      subject: `Your work today: ${mine.length} pending${overdue.length ? `, ${overdue.length} overdue` : ""}`,
      text: `Good morning ${p.name.split(" ")[0]}!\n\n${lines.join("\n")}\n\n${appUrl()}/tasks`,
      html: emailLayout(
        `Good morning, ${p.name.split(" ")[0]}`,
        `<p>You have <b>${mine.length}</b> pending task(s)${overdue.length ? ` and <b style="color:#dc2626">${overdue.length} overdue</b>` : ""}.</p>` +
          emailTable(
            mine.slice(0, 15).map((t) => [escapeHtml(t.title), STATUS_LABEL[t.status], `${fmt(t.deadline)}${isOverdue(t) ? ' <b style="color:#dc2626">overdue</b>' : ""}`]),
            ["Task", "Status", "Deadline"],
          ),
      ),
      whatsappTemplate: { name: "daily_summary", params: [p.name.split(" ")[0], String(mine.length), String(overdue.length)] },
    });
    sent++;
  }
  return { sent };
}

/** Evening: leaders (admins + managers) get a digest of their team. */
export async function runLeadershipDigest() {
  const [tasks, people] = await Promise.all([listAllTasks(), listEmployees()]);
  const since = Date.now() - 86_400_000;
  let sent = 0;
  for (const leader of people.filter((p) => p.role !== "employee")) {
    const team = leader.role === "admin" ? new Set(people.map((p) => p.id)) : reportsOf(leader, people);
    const teamTasks = tasks.filter((t) => team.has(t.assigned_to));
    if (!teamTasks.length) continue;
    const today = teamTasks.filter((t) => t.completed_at && +new Date(t.completed_at) >= since);
    const s = summarize(teamTasks);
    const rows = byEmployee(teamTasks.filter((t) => t.status !== "completed" || today.includes(t)), people)
      .slice(0, 20)
      .map((r) => [escapeHtml(r.person.name), String(today.filter((t) => t.assigned_to === r.person.id).length), String(r.pending), r.overdue ? `<b style="color:#dc2626">${r.overdue}</b>` : "0"]);
    await notify(leader, {
      kind: "daily_digest",
      subject: `Team digest ${format(new Date(), "d MMM")}: ${today.length} done today, ${s.overdue} overdue`,
      text: `Today: ${today.length} completed\nPending: ${s.pending}\nOverdue: ${s.overdue}\n\n${appUrl()}/dashboard`,
      html: emailLayout(`Team digest · ${format(new Date(), "EEEE, d MMM")}`, `<p><b>${today.length}</b> completed today · <b>${s.pending}</b> pending · <b style="color:#dc2626">${s.overdue}</b> overdue</p>` + emailTable(rows, ["Person", "Done today", "Pending", "Overdue"])),
      whatsappTemplate: { name: "daily_digest", params: [leader.name.split(" ")[0], String(today.length), String(s.pending), String(s.overdue)] },
    });
    sent++;
  }
  return { sent };
}

/** Hourly: tasks that just crossed their deadline alert the doer and the assigner. */
export async function runOverdueAlerts(windowHours = 1) {
  const [tasks, people] = await Promise.all([listAllTasks(), listEmployees()]);
  const now = Date.now();
  const fresh = tasks.filter((t) => isOverdue(t) && now - +new Date(t.deadline) < windowHours * 3_600_000);
  for (const t of fresh) {
    const doer = people.find((p) => p.id === t.assigned_to);
    const boss = people.find((p) => p.id === t.assigned_by);
    const m: Message = {
      kind: "overdue_alert",
      subject: `Overdue: ${t.title}`,
      text: `"${t.title}" (assigned to ${doer?.name}) passed its deadline of ${fmt(t.deadline)} and is still ${STATUS_LABEL[t.status]}.\n${link(t)}`,
      whatsappTemplate: { name: "overdue_alert", params: [t.title, doer?.name ?? "", fmt(t.deadline)] },
    };
    if (doer) await notify(doer, m);
    if (boss && boss.id !== doer?.id) await notify(boss, m);
  }
  return { alerts: fresh.length };
}

/** Monday: weekly report email to everyone. */
export async function runWeeklyReport() {
  const [tasks, people] = await Promise.all([listAllTasks(), listEmployees()]);
  const since = Date.now() - 7 * 86_400_000;
  const week = tasks.filter((t) => +new Date(t.created_at) >= since || (t.completed_at && +new Date(t.completed_at) >= since));
  let sent = 0;
  for (const p of people) {
    const mine = summarize(week.filter((t) => t.assigned_to === p.id));
    let leaderBlock = "";
    if (p.role !== "employee") {
      const team = p.role === "admin" ? new Set(people.map((x) => x.id)) : reportsOf(p, people);
      const rows = byEmployee(week.filter((t) => team.has(t.assigned_to)), people).map((r) => [escapeHtml(r.person.name), `${r.completionRate}%`, `${r.onTimeRate}%`, r.avgRating ? `${r.avgRating}/5` : "–", String(r.overdue)]);
      if (rows.length) leaderBlock = `<h3 style="margin-top:24px">Your team this week</h3>` + emailTable(rows, ["Person", "Completion", "On time", "Quality", "Overdue"]);
    }
    await notify(
      p,
      {
        kind: "weekly_report",
        subject: `Weekly report: ${mine.completed} completed, ${mine.pending} pending`,
        text: `Your week: ${mine.completed} completed, ${mine.pending} pending, ${mine.overdue} overdue. On-time rate ${mine.onTimeRate}%.`,
        html: emailLayout("Your weekly report", emailTable([[String(mine.total), String(mine.completed), String(mine.pending), String(mine.overdue), `${mine.onTimeRate}%`]], ["Assigned", "Completed", "Pending", "Overdue", "On time"]) + leaderBlock),
      },
      ["email"],
    );
    sent++;
  }
  return { sent };
}
