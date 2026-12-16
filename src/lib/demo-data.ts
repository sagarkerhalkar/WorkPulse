import type { Activity, Department, Employee, ExtensionRequest, Meeting, NotificationLog, Priority, Status, Subtask, Task } from "./types";

/**
 * DEMO DATA — fictional people that mirror the proposal's structure (this repository is public,
 * so real staff names are never stored here). Real people are added from Team -> Add person.
 */

const DAY = 86_400_000;
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}
const iso = (ms: number) => new Date(ms).toISOString();

const P = (
  id: string, name: string, username: string, role: Employee["role"], title: string, department: string, manager_id: string | null, city = "Bhopal", tech_admin = false,
): Employee => ({
  id, name, username, role, title, department, manager_id, city, tech_admin,
  email: `${username}@example.com`, whatsapp: `+9190000000${id.replace("u", "").padStart(2, "0")}`, telegram_chat_id: null, active: true, joined_at: "2023-04-01",
});

export const demoPeople: Employee[] = [
  P("u1", "Arjun Mehra", "ceo", "super_admin", "CEO & Co-founder", "CEO's Office", null),
  P("u2", "Kavya Sharma", "ceo.office", "super_admin", "Strategic Initiatives & Communications", "CEO's Office", "u1"),
  P("u3", "Neha Bansal", "hr.head", "core", "HR Head", "HR", "u1"),
  P("u4", "Riya Kulkarni", "commerce.head", "core", "Category Head, Commerce & CUET", "Commerce & CUET", "u1"),
  P("u5", "Karthik Iyer", "humanities.head", "core", "Category Head, Humanities & Science", "Humanities & Science", "u1"),
  P("u6", "Varun Saxena", "support.head", "core", "Support & Tech Head", "Support & Tech", "u1"),
  P("u7", "Manish Tiwari", "it.head", "head", "IT Head", "IT", "u1", "Bhopal", true),
  P("u8", "Pranav Joshi", "thumbnail.head", "head", "Thumbnail Head", "Creative & Production", "u1"),
  P("u9", "Rahul Verma", "video.tl", "lead", "Video Editing TL", "Creative & Production", "u8"),
  P("u10", "Sameer Khan", "design.tl", "lead", "Content Designers TL", "Creative & Production", "u8"),
  P("u11", "Anil Yadav", "studio.tl", "lead", "Studio TL", "Creative & Production", "u7"),
  P("u12", "Aman Gupta", "aman", "member", "Tech Team", "IT", "u7", "Noida"),
  P("u13", "Pooja Nair", "pooja", "member", "Video Editor", "Creative & Production", "u9"),
  P("u14", "Ishita Rao", "ishita", "member", "Content Designer", "Creative & Production", "u10"),
  P("u15", "Deepak Patel", "deepak", "member", "Support Executive", "Support & Tech", "u6"),
];

const TITLES: Record<string, string[]> = {
  HR: ["Recruitment requirements review", "Appraisal cycle plan", "Onboarding checklist refresh", "Hiring plan: video editors"],
  "Commerce & CUET": ["Commerce campaign strategy", "CUET content planning", "Educator integration plan", "Monthly category review"],
  "Humanities & Science": ["Class 10 to 11 transition strategy", "Board exam revision series", "Science doubt-session schedule", "NCERT alignment audit"],
  "Support & Tech": ["Support escalation workflow", "Refund SLA review", "Ticket tagging cleanup", "Parent helpline script"],
  IT: ["Task notification integration", "LMS server patching", "Backup verification report", "Laptop inventory audit"],
  "Creative & Production": ["Thumbnail design guidelines", "Board exam reels edit", "Studio lighting upgrade", "Live-class highlights edit"],
  "CEO's Office": ["Investor update deck", "Partnership MoU draft"],
};

export function demoSeed() {
  const r = rng(7);
  const now = Date.now();
  const people = structuredClone(demoPeople);
  const tasks: Task[] = [];
  const subtasks: Subtask[] = [];
  const activity: Activity[] = [];
  const extension_requests: ExtensionRequest[] = [];
  const notification_log: NotificationLog[] = [];
  const supers = ["u1", "u2"];
  let n = 0;
  let a = 0;

  const meetings: Meeting[] = [
    { id: "m1", title: "Core Team Review Meeting", held_at: iso(now - 30 * DAY), chair_id: "u1", minutes_by: "u2", attendees: ["u1", "u2", "u3", "u4", "u5", "u6", "u7"], agenda: "Quarterly priorities\nHiring\nSupport backlog", decisions: "Freeze Q1 content calendar by month end\nOpen 3 video editor positions\nCreate a support escalation workflow", minutes: "Discussed Q1 priorities. Hiring approved for video editors. Support backlog to be cleared with an escalation workflow.", minutes_link: null, created_at: iso(now - 30 * DAY), ends_at: null, location: "Board room, Bhopal", google_event_id: null, google_link: null, meet_link: null },
    { id: "m2", title: "Core Team Review Meeting", held_at: iso(now - 9 * DAY), chair_id: "u1", minutes_by: "u2", attendees: ["u1", "u2", "u4", "u5", "u6", "u7", "u8"], agenda: "Board exam season\nYouTube strategy\nNotifications platform", decisions: "Prepare YouTube content calendar\nClass 10 to 11 transition strategy is critical\nIntegrate task notifications", minutes: "Board-exam season plan reviewed. YouTube calendar owner confirmed. IT to integrate WhatsApp notifications.", minutes_link: null, created_at: iso(now - 9 * DAY), ends_at: null, location: "Board room, Bhopal", google_event_id: null, google_link: null, meet_link: null },
    { id: "m3", title: "Creative & Production Sync", held_at: iso(now - 2 * DAY), chair_id: "u2", minutes_by: "u2", attendees: ["u2", "u8", "u9", "u10", "u11"], agenda: "Thumbnail standards\nStudio schedule", decisions: "Publish thumbnail guidelines\nStudio lighting upgrade this month", minutes: "Agreed on a single thumbnail standard and a studio upgrade timeline.", minutes_link: null, created_at: iso(now - 2 * DAY), ends_at: null, location: "Board room, Bhopal", google_event_id: null, google_link: null, meet_link: null },
    { id: "m4", title: "Core Team Review Meeting", held_at: iso(Math.ceil((now + 4 * DAY) / 3_600_000) * 3_600_000), chair_id: "u1", minutes_by: "u2", attendees: ["u1", "u2", "u3", "u4", "u5", "u6", "u7", "u8"], agenda: "Review overdue action items\nBoard-exam campaign status\nQ1 hiring", decisions: "", minutes: "", minutes_link: null, created_at: iso(now - DAY), ends_at: iso(Math.ceil((now + 4 * DAY) / 3_600_000) * 3_600_000 + 3_600_000), location: "Board room, Bhopal + Google Meet", google_event_id: null, google_link: null, meet_link: null },
  ];

  const log = (task_id: string, actor_id: string, action: string, at: number, detail: string | null = null) =>
    activity.push({ id: `a${++a}`, task_id, actor_id, action, detail, at: iso(at) });

  function make(o: {
    title: string; assignee: string; by?: string; priority: Priority; created: number; deadline: number; status: Status; meeting?: string | null;
    subs?: [string, number, boolean][]; collaborators?: string[]; desc?: string; late?: boolean; extended?: number; proof?: boolean;
  }) {
    const id = `t${++n}`;
    const owner = people.find((p) => p.id === o.assignee)!;
    const by = o.by ?? (supers.includes(owner.manager_id ?? "") || !owner.manager_id ? "u2" : owner.manager_id!);
    const year = new Date(o.created).getFullYear();
    const reviewer = supers.includes(by) ? "u2" : by;
    const ack = o.status === "assigned" ? null : o.created + 3 * 3_600_000;
    const started = ["assigned", "acknowledged"].includes(o.status) ? null : o.created + DAY / 2;
    const submitted = ["submitted", "approved", "changes_requested"].includes(o.status) ? Math.min(now - 3_600_000, o.late ? o.deadline + 2 * DAY : o.deadline - DAY / 2) : null;
    const approved = o.status === "approved" ? Math.min(now, (submitted ?? now) + DAY / 3) : null;
    const original = o.deadline - (o.extended ?? 0) * DAY;
    const t: Task = {
      id, code: `NT-${year}-${String(n).padStart(3, "0")}`, title: o.title,
      description: o.desc ?? "Deliver as agreed in the meeting. Attach the final link as the deliverable and submit for review.",
      assigned_by: by, assignee_id: o.assignee, collaborators: o.collaborators ?? [], reviewer_id: reviewer, department: owner.department,
      meeting_id: o.meeting ?? null, priority: o.priority, status: o.status, created_at: iso(o.created), start_date: iso(o.created + DAY),
      deadline: iso(o.deadline), original_deadline: iso(original), extension_count: o.extended ? 1 : 0,
      acknowledged_at: ack ? iso(ack) : null, started_at: started ? iso(started) : null,
      submitted_at: submitted ? iso(submitted) : null, first_submitted_at: submitted ? iso(submitted) : null,
      approved_at: approved ? iso(approved) : null, cancelled_at: null,
      delay_reason: o.late && submitted ? "Waiting on inputs from another team." : null,
      last_activity_at: iso(approved ?? submitted ?? started ?? ack ?? o.created),
      documents: [{ label: "Brief", url: "https://docs.google.com/" }], dependencies: [], proof_required: o.proof ?? true, calendar_event_id: null,
      deliverables: submitted ? [{ label: "Final deliverable", url: "https://drive.google.com/", by: o.assignee, at: iso(submitted) }] : [],
    };
    tasks.push(t);
    (o.subs ?? []).forEach(([title, d, done], i) =>
      subtasks.push({ id: `${id}s${i}`, task_id: id, title, deadline: iso(o.created + d * DAY), done, completed_at: done ? iso(o.created + (d - 0.3) * DAY) : null, position: i }),
    );
    log(id, by, "assigned", o.created, `Assigned to ${owner.name}`);
    if (ack) log(id, o.assignee, "acknowledged", ack);
    if (started) log(id, o.assignee, "started", started);
    if (o.extended) log(id, "u2", "deadline_changed", o.created + 2 * DAY, `Extended by ${o.extended} days (approved request)`);
    if (submitted) log(id, o.assignee, "submitted", submitted, o.late ? "Late: Waiting on inputs from another team." : null);
    if (o.status === "changes_requested") log(id, reviewer, "changes_requested", (submitted ?? now) + 3_600_000, "Please add the competitor benchmark.");
    if (approved) log(id, reviewer, "approved", approved);
    if (o.status === "blocked") log(id, o.assignee, "blocked", now - DAY, "Waiting for WhatsApp template approval from Meta.");
    return t;
  }

  // ---- the proposal's showcase tasks (current) ----
  const yt = make({
    title: "Prepare YouTube Content Calendar", assignee: "u4", by: "u2", priority: "high", created: now - 2 * DAY, deadline: now + 6 * DAY, status: "in_progress", meeting: "m2",
    desc: "Build the YouTube content calendar for the board-exam season. Final deliverable: Google Sheet with weekly slots, owners and topics.",
    subs: [["Curate content ideas", 1, true], ["Conduct competitor research", 2, false], ["Finalise content buckets", 3, false], ["Prepare content calendar", 6, false], ["Submit final Google Sheet", 8, false]],
    collaborators: ["u10"],
  });
  yt.documents.push({ label: "Last season's calendar", url: "https://sheets.google.com/" });
  make({ title: "Class 10 to 11 transition strategy", assignee: "u5", priority: "critical", created: now - 8 * DAY, deadline: now - DAY, status: "in_progress", meeting: "m2", subs: [["Student survey summary", 3, true], ["Draft strategy deck", 6, false]] });
  make({ title: "Support escalation workflow", assignee: "u6", priority: "high", created: now - 3 * DAY, deadline: now + 4 * DAY, status: "assigned", meeting: "m1" });
  make({ title: "Recruitment requirements review", assignee: "u3", priority: "medium", created: now - 6 * DAY, deadline: now + 2 * DAY, status: "submitted", meeting: "m1", proof: false });
  const notif = make({ title: "Task notification integration", assignee: "u12", by: "u7", priority: "high", created: now - 4 * DAY, deadline: now + 7 * DAY, status: "blocked", meeting: "m2", subs: [["Email provider setup", 2, true], ["WhatsApp templates approved", 5, false], ["Cron jobs live", 7, false]] });
  make({ title: "Thumbnail design guidelines", assignee: "u8", priority: "medium", created: now - 10 * DAY, deadline: now - 2 * DAY, status: "approved", meeting: "m3" });
  make({ title: "Commerce campaign strategy", assignee: "u4", priority: "high", created: now - 12 * DAY, deadline: now - 4 * DAY, status: "acknowledged", meeting: "m1" });
  make({ title: "CUET content planning", assignee: "u4", priority: "medium", created: now - 10 * DAY, deadline: now - 2 * DAY, status: "in_progress" });
  make({ proof: false, title: "Studio lighting upgrade", assignee: "u11", priority: "medium", created: now - 2 * DAY, deadline: now + 1 * DAY, status: "in_progress", meeting: "m3", subs: [["Get 3 vendor quotes", 1, true], ["Install & test", 3, false]] });
  make({ title: "Board exam reels edit", assignee: "u13", priority: "high", created: now - 5 * DAY, deadline: now + 2 * DAY, status: "changes_requested", late: false });
  make({ title: "Monthly category review", assignee: "u4", priority: "medium", created: now - 4 * DAY, deadline: now + 12 * DAY, status: "submitted" });
  make({ title: "Hiring plan: video editors", assignee: "u3", priority: "high", created: now - 20 * DAY, deadline: now + 3 * DAY, status: "in_progress", meeting: "m1", extended: 5 });
  notif.dependencies = [];

  // ---- history over ~6 months for analytics ----
  const doers = people.filter((p) => p.role !== "super_admin");
  const prios: Priority[] = ["critical", "high", "high", "medium", "medium", "low"];
  for (let i = 0; i < 150; i++) {
    const p = doers[Math.floor(r() * doers.length)];
    const created = now - (6 + Math.floor(r() * 175)) * DAY;
    const deadline = created + (3 + Math.floor(r() * 10)) * DAY;
    const late = r() < 0.27;
    const roll = r();
    const status: Status = roll < 0.94 ? "approved" : "cancelled";
    const list = TITLES[p.department] ?? TITLES["CEO's Office"];
    const t = make({ title: list[Math.floor(r() * list.length)], assignee: p.id, priority: prios[Math.floor(r() * prios.length)], created, deadline, status, late, meeting: r() < 0.35 ? (r() < 0.5 ? "m1" : "m2") : null });
    if (status === "cancelled") Object.assign(t, { cancelled_at: iso(deadline), last_activity_at: iso(deadline) });
  }
  tasks.sort((x, y) => y.created_at.localeCompare(x.created_at));

  extension_requests.push({ id: "x1", task_id: "t2", requested_by: "u5", current_deadline: tasks.find((t) => t.id === "t2")!.deadline, requested_deadline: iso(now + 3 * DAY), reason: "Survey responses from two centres are still pending.", status: "pending", decided_by: null, decided_at: null, created_at: iso(now - 6 * 3_600_000) });

  const msg = (employee_id: string, kind: string, subject: string, task_id: string | null, hoursAgo: number, channel: NotificationLog["channel"] = "app") =>
    notification_log.push({ id: `n${notification_log.length + 1}`, employee_id, task_id, channel, kind, subject, body: null, status: "sent", detail: null, dedupe_key: null, read_at: null, at: iso(now - hoursAgo * 3_600_000) });
  msg("u4", "task_assigned", "New task: Prepare YouTube Content Calendar", "t1", 48);
  msg("u4", "task_assigned", "New task: Prepare YouTube Content Calendar", "t1", 48, "whatsapp");
  msg("u2", "deadline_missed", "Deadline missed: Class 10 to 11 transition strategy", "t2", 20);
  msg("u2", "submitted", "Submitted for review: Recruitment requirements review", "t4", 30);
  msg("u2", "extension_requested", "Extension requested: Class 10 to 11 transition strategy", "t2", 6);
  msg("u6", "ack_reminder", "Please acknowledge: Support escalation workflow", "t3", 40, "whatsapp");

  const heads: Record<string, string> = { "CEO's Office": "u1", HR: "u3", "Commerce & CUET": "u4", "Humanities & Science": "u5", "Support & Tech": "u6", IT: "u7", "Creative & Production": "u8" };
  const departments: Department[] = Object.entries(heads).map(([name, head_id], i) => ({ id: `d${i + 1}`, name, head_id, created_at: iso(now - 400 * DAY) }));

  return { departments, employees: people, tasks, subtasks, activity, extension_requests, meetings, notification_log };
}
