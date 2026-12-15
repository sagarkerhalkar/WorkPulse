export type Role = "admin" | "manager" | "employee";
export type Priority = "low" | "medium" | "high" | "critical";
export type Status = "not_started" | "in_progress" | "completed" | "rework";
export type ProofKind = "link" | "photo" | "video";
export type Channel = "email" | "whatsapp" | "telegram";

export interface Employee {
  id: string;
  name: string;
  email: string;
  username: string | null; // optional short login ID, e.g. "ananya"
  active: boolean;
  role: Role;
  title: string;
  department: string;
  manager_id: string | null;
  whatsapp: string | null;
  telegram_chat_id: string | null;
  city: string;
  joined_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  assigned_by: string;
  assigned_to: string;
  department: string;
  deadline: string;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  rating: number | null;
  review_comment: string | null;
}

export interface TaskUpdate {
  id: string;
  task_id: string;
  from_status: Status | null;
  to_status: Status;
  by: string;
  at: string;
  note: string | null;
}

export interface Proof {
  id: string;
  task_id: string;
  kind: ProofKind;
  url: string;
  label: string | null;
  by: string;
  at: string;
}

export interface NotificationLog {
  id: string;
  employee_id: string;
  channel: Channel;
  kind: string;
  subject: string;
  status: "sent" | "skipped" | "failed";
  detail: string | null;
  at: string;
}

export const STATUS_LABEL: Record<Status, string> = {
  not_started: "Not started",
  in_progress: "Working",
  completed: "Completed",
  rework: "Rework",
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export function isOverdue(t: Pick<Task, "status" | "deadline">, now = new Date()) {
  return t.status !== "completed" && new Date(t.deadline).getTime() < now.getTime();
}
