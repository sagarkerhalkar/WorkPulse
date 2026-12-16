/* Domain model — mirrors the "Next Toppers Command Centre" proposal (sections 01–10). */

export type Role = "super_admin" | "core" | "head" | "lead" | "member";
export type Priority = "critical" | "high" | "medium" | "low";
export type Status =
  | "assigned"
  | "acknowledged"
  | "in_progress"
  | "blocked"
  | "on_hold"
  | "submitted"
  | "changes_requested"
  | "approved"
  | "cancelled";
export type Channel = "app" | "email" | "whatsapp" | "telegram";

export interface Employee {
  id: string;
  name: string;
  email: string;
  username: string | null;
  role: Role;
  tech_admin: boolean; // platform maintenance rights (people, settings) without business approval authority
  title: string;
  department: string;
  manager_id: string | null;
  whatsapp: string | null;
  telegram_chat_id: string | null;
  city: string;
  active: boolean;
  joined_at: string;
}

export interface LinkRef {
  label: string;
  url: string;
}

export interface Deliverable extends LinkRef {
  by: string;
  at: string;
}

export interface Task {
  id: string;
  code: string; // NT-2026-001
  title: string;
  description: string;
  assigned_by: string;
  assignee_id: string; // one primary accountable owner
  collaborators: string[];
  reviewer_id: string;
  department: string;
  meeting_id: string | null;
  priority: Priority;
  status: Status;
  created_at: string; // assignment date (auto)
  start_date: string | null;
  deadline: string;
  original_deadline: string; // never changes: extensions can't hide delays
  extension_count: number;
  acknowledged_at: string | null;
  started_at: string | null;
  submitted_at: string | null; // latest submission
  first_submitted_at: string | null;
  approved_at: string | null;
  cancelled_at: string | null;
  delay_reason: string | null;
  last_activity_at: string;
  documents: LinkRef[];
  deliverables: Deliverable[];
  dependencies: string[]; // task ids
  calendar_event_id: string | null; // Google Calendar deadline event, if created
  proof_required: boolean; // chosen at assignment: must a work-proof link be attached to submit?
}

export interface Department {
  id: string;
  name: string;
  head_id: string | null;
  created_at: string;
}

export interface Subtask {
  id: string;
  task_id: string;
  title: string;
  deadline: string | null;
  done: boolean;
  completed_at: string | null;
  position: number;
}

export interface Activity {
  id: string;
  task_id: string;
  actor_id: string;
  action: string; // assigned | acknowledged | started | subtask_done | update | blocked | ... (append-only)
  detail: string | null;
  at: string;
}

export interface ExtensionRequest {
  id: string;
  task_id: string;
  requested_by: string;
  current_deadline: string;
  requested_deadline: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  decided_by: string | null;
  decided_at: string | null;
  created_at: string;
}

export interface Meeting {
  id: string;
  title: string;
  held_at: string;
  chair_id: string;
  minutes_by: string;
  attendees: string[];
  agenda: string;
  decisions: string;
  minutes: string;
  minutes_link: string | null;
  created_at: string;
  ends_at: string | null;
  location: string | null;
  google_event_id: string | null; // set when the meeting was sent to Google Calendar
  google_link: string | null;
  meet_link: string | null;
}

export interface NotificationLog {
  id: string;
  employee_id: string;
  task_id: string | null;
  channel: Channel;
  kind: string;
  subject: string;
  body: string | null;
  status: "sent" | "skipped" | "failed";
  detail: string | null;
  dedupe_key: string | null;
  read_at: string | null;
  at: string;
}

/* ------------------------------------------------------------- labels */

export const ROLE_LABEL: Record<Role, string> = {
  super_admin: "Super Admin",
  core: "Core Team",
  head: "Department Head",
  lead: "Team Lead",
  member: "Task Assignee",
};

export const STATUS_LABEL: Record<Status, string> = {
  assigned: "Not acknowledged",
  acknowledged: "Acknowledged",
  in_progress: "In progress",
  blocked: "Blocked",
  on_hold: "On hold",
  submitted: "Under review",
  changes_requested: "Changes requested",
  approved: "Approved & closed",
  cancelled: "Cancelled",
};

export const PRIORITY_LABEL: Record<Priority, string> = { critical: "Critical", high: "High", medium: "Medium", low: "Low" };
export const PRIORITY_ORDER: Record<Priority, number> = { critical: 0, high: 1, medium: 2, low: 3 };

/* ------------------------------------------------------------- derived */

const WORKING: Status[] = ["assigned", "acknowledged", "in_progress", "blocked", "on_hold", "changes_requested"];

export const isOpen = (t: Pick<Task, "status">) => t.status !== "approved" && t.status !== "cancelled";
/** Overdue is calculated from the deadline, never set by hand. Work already submitted is not "overdue". */
export const isOverdue = (t: Pick<Task, "status" | "deadline">, now = Date.now()) => WORKING.includes(t.status) && +new Date(t.deadline) < now;
export const daysLate = (t: Pick<Task, "deadline">, now = Date.now()) => Math.max(0, Math.floor((now - +new Date(t.deadline)) / 86_400_000));
export const isLateSubmission = (t: Pick<Task, "first_submitted_at" | "original_deadline">) =>
  Boolean(t.first_submitted_at && t.first_submitted_at > t.original_deadline);
export const progressOf = (subs: Pick<Subtask, "done">[]) => (subs.length ? Math.round((subs.filter((s) => s.done).length / subs.length) * 100) : 0);
