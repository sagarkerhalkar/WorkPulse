import { NextResponse } from "next/server";
import { fmtDateTime } from "@/lib/format";
import { getCurrentUser, listAllPeople } from "@/lib/people";
import { byDepartment, byPerson, onTime } from "@/lib/stats";
import { all } from "@/lib/store";
import { visibleTasks } from "@/lib/tasks";
import { PRIORITY_LABEL, STATUS_LABEL, isOverdue, progressOf } from "@/lib/types";

export const dynamic = "force-dynamic";

const csv = (rows: (string | number | null)[][]) =>
  "﻿" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n"); // BOM so Excel opens UTF-8 correctly

/** Downloadable reports (opens in Excel / Google Sheets). ?type=tasks|people|departments */
export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const type = new URL(req.url).searchParams.get("type") ?? "tasks";
  const [tasks, people, subs, meetings] = await Promise.all([visibleTasks(me), listAllPeople(), all("subtasks"), all("meetings")]);
  const name = (id: string) => people.find((p) => p.id === id)?.name ?? "";
  let rows: (string | number | null)[][];
  if (type === "people") {
    rows = [["Person", "Department", "Assigned", "Completed", "Completion %", "On-time %", "Avg delay (days)", "Overdue", "Repeated extensions"]];
    byPerson(tasks, people).forEach((r) => rows.push([r.person.name, r.person.department, r.total, r.completed, r.completionRate, r.onTimeRate, r.avgDelayDays, r.overdue, r.extended]));
  } else if (type === "departments") {
    rows = [["Department", "Assigned", "Completed", "Completion %", "On-time %", "Avg delay (days)", "Overdue", "Awaiting review"]];
    byDepartment(tasks).forEach((d) => rows.push([d.department, d.total, d.completed, d.completionRate, d.onTimeRate, d.avgDelayDays, d.overdue, d.underReview]));
  } else {
    rows = [["Task ID", "Title", "Assignee", "Assigned by", "Reviewer", "Department", "Meeting", "Priority", "Status", "Overdue", "Progress %", "Assigned on", "Original deadline", "Current deadline", "Extensions", "Submitted", "On time", "Approved", "Delay reason"]];
    tasks.forEach((t) =>
      rows.push([
        t.code, t.title, name(t.assignee_id), name(t.assigned_by), name(t.reviewer_id), t.department, meetings.find((m) => m.id === t.meeting_id)?.title ?? "",
        PRIORITY_LABEL[t.priority], STATUS_LABEL[t.status], isOverdue(t) ? "Yes" : "No", progressOf(subs.filter((s) => s.task_id === t.id)),
        fmtDateTime(t.created_at), fmtDateTime(t.original_deadline), fmtDateTime(t.deadline), t.extension_count,
        t.first_submitted_at ? fmtDateTime(t.first_submitted_at) : "", t.first_submitted_at ? (onTime(t) ? "Yes" : "No") : "", t.approved_at ? fmtDateTime(t.approved_at) : "", t.delay_reason ?? "",
      ]),
    );
  }
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="command-centre-${type}-${stamp}.csv"` } });
}
