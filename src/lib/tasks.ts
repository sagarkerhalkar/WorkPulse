import "server-only";
import { fmtDate, fmtDateTime } from "./format";
import { createCalendarEvent, deleteCalendarEvent, googleConfigured, updateCalendarEvent } from "./google";
import { appUrl, emailLayout, emailTable, escapeHtml, notify } from "./notify";
import { canApprove, canCancel, canChangeDeadline, canComment, isOwner, isSuper } from "./permissions";
import { listPeople, reportsOf } from "./people";
import { all, insert, one, update } from "./store";
import { PRIORITY_LABEL, isOpen, type Employee, type ExtensionRequest, type LinkRef, type Priority, type Status, type Task } from "./types";

/* =====================================================================
   Task workflow (proposal §03, §04, §05, §10). Every change:
   1) checks permission  2) updates the task  3) appends to the activity log  4) notifies people
   ===================================================================== */

export class Denied extends Error {}
const now = () => new Date().toISOString();
const first = (n: string) => n.split(" ")[0];
const link = (t: Task) => `${appUrl()}/tasks/${t.id}`;

async function log(task: Task, actor: Employee, action: string, detail: string | null = null) {
  await insert("activity", { task_id: task.id, actor_id: actor.id, action, detail, at: now() });
  await update("tasks", task.id, { last_activity_at: now() });
}

async function load(id: string) {
  const t = await one("tasks", id);
  if (!t) throw new Denied("Task not found.");
  return t;
}

async function supers() {
  return (await listPeople()).filter((p) => p.role === "super_admin");
}

/* ------------------------------------------------------------- queries */

/** Super admins see everything; others see what they own, assigned, review, collaborate on, or their team's. */
export async function visibleTasks(me: Employee): Promise<Task[]> {
  const tasks = (await all("tasks")).sort((a, b) => b.created_at.localeCompare(a.created_at));
  if (isSuper(me)) return tasks;
  const team = reportsOf(me, await listPeople());
  return tasks.filter((t) => t.assignee_id === me.id || t.assigned_by === me.id || t.reviewer_id === me.id || t.collaborators.includes(me.id) || team.has(t.assignee_id));
}

export async function canView(me: Employee, t: Task) {
  return (await visibleTasks(me)).some((x) => x.id === t.id);
}

export async function taskBundle(id: string) {
  const task = await one("tasks", id);
  if (!task) return null;
  const [subtasks, activity, extensions, meeting, deps] = await Promise.all([
    all("subtasks", { task_id: id }),
    all("activity", { task_id: id }),
    all("extension_requests", { task_id: id }),
    task.meeting_id ? one("meetings", task.meeting_id) : null,
    Promise.all(task.dependencies.map((d) => one("tasks", d))),
  ]);
  return {
    task,
    subtasks: subtasks.sort((a, b) => a.position - b.position),
    activity: activity.sort((a, b) => b.at.localeCompare(a.at)),
    extensions: extensions.sort((a, b) => b.created_at.localeCompare(a.created_at)),
    meeting,
    dependencies: deps.filter(Boolean) as Task[],
  };
}

/** People this user may assign work to. */
export async function assignablePeople(me: Employee) {
  const people = await listPeople();
  if (isSuper(me)) return people;
  const team = reportsOf(me, people);
  return people.filter((p) => team.has(p.id) || p.id === me.id);
}

async function nextCode() {
  const year = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", year: "numeric" }).format(new Date());
  const used = (await all("tasks")).map((t) => t.code).filter((c) => c.startsWith(`NT-${year}-`)).map((c) => Number(c.split("-")[2]) || 0);
  return `NT-${year}-${String((used.length ? Math.max(...used) : 0) + 1).padStart(3, "0")}`;
}

/* ------------------------------------------------------------- create */

export interface NewTask {
  title: string;
  description: string;
  assignee_id: string;
  collaborators: string[];
  reviewer_id: string | null;
  priority: Priority;
  start_date: string | null;
  deadline: string;
  meeting_id: string | null;
  subtasks: { title: string; deadline: string | null }[];
  documents: LinkRef[];
  dependencies: string[];
  proof_required: boolean;
  google_calendar?: boolean; // add the deadline to the owner's Google Calendar (needs Google setup)
}

const deadlineEvent = (t: Task, people: Employee[]) => ({
  summary: `Deadline: ${t.title} (${t.code})`,
  description: `${t.description}\n\nOpen in Command Centre: ${link(t)}`,
  start: new Date(+new Date(t.deadline) - 30 * 60_000).toISOString(),
  end: t.deadline,
  attendees: people.filter((p) => p.id === t.assignee_id || t.collaborators.includes(p.id)).map((p) => p.email),
});

/** Calendar sync must never block the workflow: failures are logged, not thrown. */
async function calendarSafely(t: Task, actor: Employee, fn: () => Promise<void>) {
  if (!googleConfigured) return;
  try {
    await fn();
  } catch (e) {
    await insert("activity", { task_id: t.id, actor_id: actor.id, action: "calendar_error", detail: String(e).slice(0, 300), at: now() });
  }
}

export async function createTask(me: Employee, input: NewTask): Promise<Task> {
  const allowed = new Set((await assignablePeople(me)).map((p) => p.id));
  if (!allowed.has(input.assignee_id)) throw new Denied("You can only assign work to people in your reporting line.");
  if (+new Date(input.deadline) < Date.now()) throw new Denied("The deadline must be in the future.");
  const people = await listPeople();
  const assignee = people.find((p) => p.id === input.assignee_id)!;
  const reviewer = input.reviewer_id ?? (isSuper(me) ? me.id : me.id);

  const task = await insert("tasks", {
    code: await nextCode(),
    title: input.title,
    description: input.description,
    assigned_by: me.id,
    assignee_id: input.assignee_id,
    collaborators: input.collaborators.filter((c) => c !== input.assignee_id),
    reviewer_id: reviewer,
    department: assignee.department,
    meeting_id: input.meeting_id,
    priority: input.priority,
    status: "assigned",
    created_at: now(),
    start_date: input.start_date,
    deadline: input.deadline,
    original_deadline: input.deadline,
    extension_count: 0,
    acknowledged_at: null,
    started_at: null,
    submitted_at: null,
    first_submitted_at: null,
    approved_at: null,
    cancelled_at: null,
    delay_reason: null,
    last_activity_at: now(),
    documents: input.documents,
    deliverables: [],
    dependencies: input.dependencies,
    proof_required: input.proof_required,
    calendar_event_id: null,
  });
  for (const [i, s] of input.subtasks.entries()) {
    await insert("subtasks", { task_id: task.id, title: s.title, deadline: s.deadline, done: false, completed_at: null, position: i });
  }
  await log(task, me, "assigned", `Assigned to ${assignee.name}`);
  if (input.google_calendar !== false)
    await calendarSafely(task, me, async () => {
      const ev = await createCalendarEvent(deadlineEvent(task, people));
      await update("tasks", task.id, { calendar_event_id: ev.id });
    });

  const subs = input.subtasks.length;
  await notify(
    assignee,
    {
      kind: "task_assigned",
      taskId: task.id,
      subject: `New task assigned: ${task.title}`,
      text: `Hi ${first(assignee.name)},\nA new task has been assigned to you by ${me.name}.\n\nTask: ${task.title} (${task.code})\nPriority: ${PRIORITY_LABEL[task.priority]}\nDeadline: ${fmtDate(task.deadline)}\nSubtasks: ${subs}\n\nPlease acknowledge it on your dashboard: ${link(task)}`,
      html: emailLayout(
        "New task assigned",
        `<p>Hi ${escapeHtml(first(assignee.name))},</p><p><b>${escapeHtml(me.name)}</b> assigned you a task. Please acknowledge it on your dashboard.</p>` +
          emailTable([[`${escapeHtml(task.title)}<br/><span style="color:#6b7194;font-size:12px">${task.code}</span>`, PRIORITY_LABEL[task.priority], fmtDate(task.deadline), String(subs)]], ["Task", "Priority", "Deadline", "Subtasks"]),
        { label: "View assigned task", path: `/tasks/${task.id}` },
      ),
      whatsappTemplate: { name: "task_assigned", params: [first(assignee.name), task.title, me.name, PRIORITY_LABEL[task.priority], fmtDate(task.deadline), String(subs)] },
    },
    ["whatsapp", "email"],
  );
  for (const c of people.filter((p) => task.collaborators.includes(p.id))) {
    await notify(c, { kind: "collaborator_added", taskId: task.id, subject: `You're a collaborator on ${task.title}`, text: `${assignee.name} owns this task; you're contributing. ${link(task)}` }, ["email"]);
  }
  return task;
}

/* ------------------------------------------------------------- lifecycle */

export async function acknowledge(me: Employee, id: string) {
  const t = await load(id);
  if (!isOwner(t, me)) throw new Denied("Only the assignee can acknowledge this task.");
  if (t.status !== "assigned") return t;
  await update("tasks", id, { status: "acknowledged", acknowledged_at: now() });
  await log(t, me, "acknowledged", "Confirmed receipt and understanding");
}

export async function startWork(me: Employee, id: string) {
  const t = await load(id);
  if (!isOwner(t, me)) throw new Denied("Only the assignee can start this task.");
  if (!["assigned", "acknowledged", "changes_requested", "on_hold", "blocked"].includes(t.status)) return;
  await update("tasks", id, { status: "in_progress", started_at: t.started_at ?? now(), acknowledged_at: t.acknowledged_at ?? now() });
  await log(t, me, t.status === "blocked" ? "unblocked" : "started");
}

export async function toggleSubtask(me: Employee, taskId: string, subId: string, done: boolean) {
  const t = await load(taskId);
  if (!isOwner(t, me) && !t.collaborators.includes(me.id)) throw new Denied("Only the assignee or collaborators can update milestones.");
  if (!isOpen(t) || t.status === "submitted") throw new Denied("This task is not open for updates.");
  const s = await one("subtasks", subId);
  if (!s || s.task_id !== taskId) throw new Denied("Milestone not found.");
  await update("subtasks", subId, { done, completed_at: done ? now() : null });
  if (["assigned", "acknowledged"].includes(t.status) && isOwner(t, me)) await update("tasks", taskId, { status: "in_progress", started_at: now(), acknowledged_at: t.acknowledged_at ?? now() });
  await log(t, me, done ? "subtask_done" : "subtask_reopened", s.title);
}

export async function addSubtask(me: Employee, taskId: string, title: string, deadline: string | null) {
  const t = await load(taskId);
  if (!isOwner(t, me) && t.assigned_by !== me.id && !isSuper(me)) throw new Denied("You can't add milestones to this task.");
  const n = (await all("subtasks", { task_id: taskId })).length;
  await insert("subtasks", { task_id: taskId, title, deadline, done: false, completed_at: null, position: n });
  await log(t, me, "subtask_added", title);
}

export async function addUpdate(me: Employee, taskId: string, note: string) {
  const t = await load(taskId);
  if (!canComment(t, me)) throw new Denied("You can't comment on this task.");
  await log(t, me, "update", note);
}

export async function addDocument(me: Employee, taskId: string, doc: LinkRef) {
  const t = await load(taskId);
  if (!canComment(t, me)) throw new Denied("You can't add documents to this task.");
  await update("tasks", taskId, { documents: [...t.documents, doc] });
  await log(t, me, "document_added", doc.label);
}

/** Work proof attached before (or alongside) submission. Links may be internal file links (/api/files/...). */
export async function addDeliverable(me: Employee, taskId: string, d: LinkRef) {
  const t = await load(taskId);
  if (!isOwner(t, me) && !t.collaborators.includes(me.id)) throw new Denied("Only the owner or collaborators can attach work proof.");
  if (!isOpen(t) || t.status === "submitted") throw new Denied("This task is not open for new proof.");
  await update("tasks", taskId, { deliverables: [...t.deliverables, { ...d, by: me.id, at: now() }] });
  await log(t, me, "proof_added", d.label);
}

export async function reportBlocker(me: Employee, taskId: string, note: string) {
  const t = await load(taskId);
  if (!isOwner(t, me)) throw new Denied("Only the assignee can report a blocker.");
  await update("tasks", taskId, { status: "blocked" });
  await log(t, me, "blocked", note);
  const people = await listPeople();
  const to = people.filter((p) => p.id === t.reviewer_id || p.id === t.assigned_by || p.role === "super_admin");
  for (const p of to) await notify(p, { kind: "blocker", taskId, subject: `Blocker reported: ${t.title}`, text: `${me.name} is blocked on ${t.code}: ${note}\n${link(t)}` }, ["email"]);
}

export async function setHold(me: Employee, taskId: string, hold: boolean, note: string) {
  const t = await load(taskId);
  if (!isSuper(me) && t.assigned_by !== me.id) throw new Denied("Only the assigner or CEO's Office can put a task on hold.");
  await update("tasks", taskId, { status: hold ? "on_hold" : "in_progress" });
  await log(t, me, hold ? "on_hold" : "resumed", note || null);
}

export async function submitForReview(me: Employee, taskId: string, deliverable: LinkRef | null, delayReason: string) {
  const t = await load(taskId);
  if (!isOwner(t, me)) throw new Denied("Only the assignee can submit this task.");
  if (!["in_progress", "acknowledged", "changes_requested", "assigned"].includes(t.status)) throw new Denied("This task can't be submitted right now.");
  const deliverables = deliverable ? [...t.deliverables, { ...deliverable, by: me.id, at: now() }] : t.deliverables;
  if (t.proof_required && !deliverables.length) throw new Denied("This task needs work proof: add the link to your finished work before submitting.");
  const late = Date.now() > +new Date(t.deadline);
  if (late && !delayReason.trim()) throw new Denied("This is past the deadline: explain the delay before submitting.");
  await update("tasks", taskId, {
    status: "submitted",
    deliverables,
    submitted_at: now(),
    first_submitted_at: t.first_submitted_at ?? now(),
    delay_reason: late ? delayReason.trim() : t.delay_reason,
    acknowledged_at: t.acknowledged_at ?? now(),
    started_at: t.started_at ?? now(),
  });
  await log(t, me, "submitted", late ? `Late: ${delayReason.trim()}` : deliverable ? `Deliverable: ${deliverable.label}` : deliverables.length ? null : "Submitted without a proof link (optional for this task)");
  const reviewer = (await listPeople()).find((p) => p.id === t.reviewer_id);
  if (reviewer)
    await notify(reviewer, { kind: "submitted", taskId, subject: `Submitted for review: ${t.title}`, text: `${me.name} submitted ${t.code} for your review.${late ? `\nDelay reason: ${delayReason}` : ""}\n${link(t)}` }, ["email"]);
}

export async function approve(me: Employee, taskId: string, note: string) {
  const t = await load(taskId);
  if (!canApprove(t, me)) throw new Denied("Only the reviewer or CEO's Office can approve.");
  if (t.status !== "submitted") throw new Denied("Only submitted work can be approved.");
  await update("tasks", taskId, { status: "approved", approved_at: now() });
  await log(t, me, "approved", note || null);
  const owner = (await listPeople()).find((p) => p.id === t.assignee_id);
  if (owner) await notify(owner, { kind: "approved", taskId, subject: `Approved: ${t.title}`, text: `${me.name} approved and closed ${t.code}.${note ? `\n"${note}"` : ""}` }, ["email"]);
}

export async function requestChanges(me: Employee, taskId: string, note: string) {
  const t = await load(taskId);
  if (!canApprove(t, me)) throw new Denied("Only the reviewer or CEO's Office can request changes.");
  if (t.status !== "submitted" && t.status !== "approved") throw new Denied("Only submitted or closed work can be sent back.");
  if (!note.trim()) throw new Denied("Explain what needs to change.");
  await update("tasks", taskId, { status: "changes_requested", approved_at: null });
  await log(t, me, t.status === "approved" ? "reopened" : "changes_requested", note);
  const owner = (await listPeople()).find((p) => p.id === t.assignee_id);
  if (owner)
    await notify(owner, { kind: "changes_requested", taskId, subject: `Changes requested: ${t.title}`, text: `${me.name} sent ${t.code} back: ${note}\n${link(t)}`, whatsappTemplate: { name: "changes_requested", params: [first(owner.name), t.title, me.name] } }, ["whatsapp", "email"]);
}

export async function cancelTask(me: Employee, taskId: string, reason: string) {
  const t = await load(taskId);
  if (!canCancel(t, me)) throw new Denied("Only the assigner or CEO's Office can cancel a task.");
  if (!reason.trim()) throw new Denied("Give a reason for cancelling.");
  await update("tasks", taskId, { status: "cancelled", cancelled_at: now() });
  await log(t, me, "cancelled", reason);
  if (t.calendar_event_id) await calendarSafely(t, me, () => deleteCalendarEvent(t.calendar_event_id!));
}

/** Deadline changes keep the original deadline and count every extension (proposal §10). */
export async function changeDeadline(me: Employee, taskId: string, newDeadline: string, reason: string) {
  const t = await load(taskId);
  if (!canChangeDeadline(t, me)) throw new Denied("Only the CEO's Office can change deadlines.");
  if (!reason.trim()) throw new Denied("Give a reason for the change.");
  await update("tasks", taskId, { deadline: newDeadline, extension_count: t.extension_count + 1 });
  await log(t, me, "deadline_changed", `${fmtDateTime(t.deadline)} → ${fmtDateTime(newDeadline)}: ${reason}`);
  if (t.calendar_event_id) await calendarSafely(t, me, () => updateCalendarEvent(t.calendar_event_id!, { start: new Date(+new Date(newDeadline) - 30 * 60_000).toISOString(), end: newDeadline }));
  const people = await listPeople();
  const to = people.filter((p) => p.id === t.assignee_id || p.id === t.reviewer_id || t.collaborators.includes(p.id));
  for (const p of to)
    await notify(p, { kind: "deadline_modified", taskId, subject: `Deadline changed: ${t.title}`, text: `New deadline for ${t.code}: ${fmtDateTime(newDeadline)} (was ${fmtDateTime(t.deadline)}).\nReason: ${reason}` }, ["email"]);
}

export async function requestExtension(me: Employee, taskId: string, requested: string, reason: string) {
  const t = await load(taskId);
  if (!isOwner(t, me)) throw new Denied("Only the assignee can request an extension.");
  if (!reason.trim()) throw new Denied("A reason is required.");
  if (+new Date(requested) <= +new Date(t.deadline)) throw new Denied("The new date must be after the current deadline.");
  if ((await all("extension_requests", { task_id: taskId, status: "pending" })).length) throw new Denied("There is already a pending request for this task.");
  await insert("extension_requests", { task_id: taskId, requested_by: me.id, current_deadline: t.deadline, requested_deadline: requested, reason, status: "pending", decided_by: null, decided_at: null, created_at: now() });
  await log(t, me, "extension_requested", `To ${fmtDateTime(requested)}: ${reason}`);
  for (const p of await supers()) await notify(p, { kind: "extension_requested", taskId, subject: `Extension requested: ${t.title}`, text: `${me.name} asks to move ${t.code} to ${fmtDateTime(requested)}.\nReason: ${reason}\n${link(t)}` }, ["email"]);
}

export async function decideExtension(me: Employee, reqId: string, approveIt: boolean, note: string) {
  if (!isSuper(me)) throw new Denied("Only the CEO's Office can decide extension requests.");
  const r = (await one("extension_requests", reqId)) as ExtensionRequest | null;
  if (!r || r.status !== "pending") throw new Denied("Request not found or already decided.");
  await update("extension_requests", reqId, { status: approveIt ? "approved" : "rejected", decided_by: me.id, decided_at: now() });
  const t = await load(r.task_id);
  if (approveIt) await changeDeadline(me, t.id, r.requested_deadline, `Extension approved${note ? `: ${note}` : ""}`);
  else await log(t, me, "extension_rejected", note || null);
  const owner = (await listPeople()).find((p) => p.id === r.requested_by);
  if (owner && !approveIt) await notify(owner, { kind: "extension_rejected", taskId: t.id, subject: `Extension not approved: ${t.title}`, text: `The current deadline stays: ${fmtDateTime(t.deadline)}.${note ? `\n${note}` : ""}` }, ["email"]);
}

/* ------------------------------------------------------------- edit / reassign */

export interface TaskEdit {
  title: string;
  description: string;
  priority: Priority;
  assignee_id: string;
  reviewer_id: string;
  collaborators: string[];
  proof_required: boolean;
}

/** Super Admin (or the person who assigned it) can edit everything except the deadline history. */
export async function editTask(me: Employee, taskId: string, e: TaskEdit) {
  const t = await load(taskId);
  if (!isSuper(me) && t.assigned_by !== me.id) throw new Denied("Only the CEO's Office or the person who assigned this task can edit it.");
  if (!e.title.trim()) throw new Denied("The title can't be empty.");
  const people = await listPeople();
  if (e.assignee_id !== t.assignee_id) {
    const allowed = new Set((await assignablePeople(me)).map((p) => p.id));
    if (!allowed.has(e.assignee_id)) throw new Denied("You can only reassign to people in your reporting line.");
  }
  const changes: string[] = [];
  if (e.title.trim() !== t.title) changes.push("title");
  if (e.description !== t.description) changes.push("description");
  if (e.priority !== t.priority) changes.push(`priority → ${PRIORITY_LABEL[e.priority]}`);
  if (e.reviewer_id !== t.reviewer_id) changes.push(`reviewer → ${people.find((p) => p.id === e.reviewer_id)?.name}`);
  if (e.proof_required !== t.proof_required) changes.push(e.proof_required ? "work proof now required" : "work proof now optional");
  if (e.collaborators.join() !== t.collaborators.join()) changes.push("collaborators");
  const newOwner = e.assignee_id !== t.assignee_id ? people.find((p) => p.id === e.assignee_id) : null;
  await update("tasks", taskId, {
    title: e.title.trim(),
    description: e.description,
    priority: e.priority,
    reviewer_id: e.reviewer_id,
    collaborators: e.collaborators.filter((c) => c !== e.assignee_id),
    proof_required: e.proof_required,
    ...(newOwner ? { assignee_id: newOwner.id, department: newOwner.department, status: "assigned" as Status, acknowledged_at: null } : {}),
  });
  if (newOwner) {
    await log(t, me, "reassigned", `${people.find((p) => p.id === t.assignee_id)?.name ?? "?"} → ${newOwner.name}`);
    const fresh = (await one("tasks", taskId))!;
    await notify(newOwner, {
      kind: "task_assigned", taskId, subject: `Task reassigned to you: ${fresh.title}`,
      text: `Hi ${first(newOwner.name)}, ${me.name} reassigned ${fresh.code} to you. Deadline: ${fmtDate(fresh.deadline)}. Please acknowledge it: ${link(fresh)}`,
      whatsappTemplate: { name: "task_assigned", params: [first(newOwner.name), fresh.title, me.name, PRIORITY_LABEL[fresh.priority], fmtDate(fresh.deadline), "-"] },
    }, ["whatsapp", "email"]);
  }
  if (changes.length) await log(t, me, "edited", changes.join(", "));
  if (t.calendar_event_id && (newOwner || changes.some((c) => c === "title" || c === "collaborators"))) {
    const fresh = (await one("tasks", taskId))!;
    await calendarSafely(fresh, me, () => updateCalendarEvent(t.calendar_event_id!, { summary: deadlineEvent(fresh, people).summary, attendees: deadlineEvent(fresh, people).attendees }));
  }
}

/* ------------------------------------------------------------- meetings (proposal §07) */

export interface NewMeeting {
  title: string;
  held_at: string;
  ends_at: string | null;
  location: string | null;
  chair_id: string;
  attendees: string[];
  agenda: string;
  decisions: string;
  minutes: string;
  minutes_link: string | null;
  google: boolean; // send Google Calendar invites
  meet: boolean; // add a Google Meet link
}

/** Records a past meeting or schedules a future one. Scheduling can send Google Calendar invites + Meet link. */
export async function createMeeting(me: Employee, m: NewMeeting) {
  if (me.role === "member") throw new Denied("You can't create meeting records.");
  const { google, meet, ...rest } = m;
  const meeting = await insert("meetings", { ...rest, minutes_by: me.id, created_at: now(), google_event_id: null, google_link: null, meet_link: null });
  let calendarError: string | null = null;
  if (google && googleConfigured) {
    try {
      const people = await listPeople();
      const ev = await createCalendarEvent({
        summary: m.title,
        description: `${m.agenda ? `Agenda:\n${m.agenda}\n\n` : ""}Meeting record: ${appUrl()}/meetings/${meeting.id}`,
        start: m.held_at,
        end: m.ends_at ?? new Date(+new Date(m.held_at) + 3_600_000).toISOString(),
        location: m.location,
        attendees: people.filter((p) => m.attendees.includes(p.id) || p.id === m.chair_id).map((p) => p.email),
        meet,
      });
      await update("meetings", meeting.id, { google_event_id: ev.id, google_link: ev.link, meet_link: ev.meet });
    } catch (e) {
      calendarError = String((e as Error).message).slice(0, 200);
    }
  }
  return { meeting, calendarError };
}

/** Saves minutes/decisions after the meeting took place. */
export async function updateMinutes(me: Employee, id: string, m: { decisions: string; minutes: string; minutes_link: string | null }) {
  if (me.role === "member") throw new Denied("You can't edit meeting records.");
  await update("meetings", id, m);
}

export async function meetingBundle(id: string) {
  const meeting = await one("meetings", id);
  if (!meeting) return null;
  const meetings = (await all("meetings")).sort((a, b) => a.held_at.localeCompare(b.held_at));
  const prev = meetings.filter((m) => m.held_at < meeting.held_at).pop() ?? null;
  const tasks = await all("tasks");
  return {
    meeting,
    actions: tasks.filter((t) => t.meeting_id === id),
    previous: prev,
    previousPending: prev ? tasks.filter((t) => t.meeting_id === prev.id && isOpen(t)) : [],
  };
}

export type { Status };
