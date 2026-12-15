import "server-only";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "./config";
import { demoEmployees, demoSeed } from "./demo-data";
import { supabaseAdmin, supabaseServer } from "./supabase";
import type { Employee, NotificationLog, Priority, Proof, ProofKind, Status, Task, TaskUpdate } from "./types";

/**
 * Data repository. Every page and action goes through this file.
 * - With Supabase env vars set, it reads/writes Postgres.
 * - Without them, it runs in DEMO mode on in-memory sample data, so the app can be shown instantly.
 */

type DemoDB = ReturnType<typeof demoSeed> & { employees: Employee[] };
const g = globalThis as unknown as { __wpDemo?: DemoDB };
function demo(): DemoDB {
  if (!g.__wpDemo) g.__wpDemo = { ...demoSeed(), employees: structuredClone(demoEmployees) };
  return g.__wpDemo;
}
const uid = () => Math.random().toString(36).slice(2, 10);

export const DEMO_COOKIE = "wp_demo_user";

/* ------------------------------------------------------------------ users */

export async function getCurrentUser(): Promise<Employee | null> {
  if (!isSupabaseConfigured) {
    const id = (await cookies()).get(DEMO_COOKIE)?.value;
    return demo().employees.find((e) => e.id === id) ?? null;
  }
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const { data: emp } = await supabaseAdmin().from("employees").select("*").eq("auth_user_id", data.user.id).maybeSingle();
  return (emp as Employee) ?? null;
}

export async function listEmployees(): Promise<Employee[]> {
  if (!isSupabaseConfigured) return demo().employees;
  const { data } = await supabaseAdmin().from("employees").select("*").eq("active", true).order("name");
  return (data as Employee[]) ?? [];
}

export async function getEmployee(id: string) {
  return (await listEmployees()).find((e) => e.id === id) ?? null;
}

export async function linkTelegram(employeeId: string, chatId: string) {
  if (!isSupabaseConfigured) {
    const e = demo().employees.find((x) => x.id === employeeId);
    if (e) e.telegram_chat_id = chatId;
    return;
  }
  await supabaseAdmin().from("employees").update({ telegram_chat_id: chatId }).eq("id", employeeId);
}

/** IDs of everyone who reports (directly or indirectly) to this person. */
export function reportsOf(me: Employee, all: Employee[]): Set<string> {
  const out = new Set<string>();
  const walk = (id: string) =>
    all.filter((e) => e.manager_id === id).forEach((e) => {
      if (!out.has(e.id)) {
        out.add(e.id);
        walk(e.id);
      }
    });
  walk(me.id);
  return out;
}

export function canAssign(me: Employee) {
  return me.role === "admin" || me.role === "manager";
}

/* ------------------------------------------------------------------ tasks */

export async function listAllTasks(): Promise<Task[]> {
  if (!isSupabaseConfigured) return [...demo().tasks].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const { data } = await supabaseAdmin().from("tasks").select("*").order("created_at", { ascending: false }).limit(5000);
  return (data as Task[]) ?? [];
}

/** Tasks visible to a user: admins see all, managers see their team's, employees see their own. */
export async function listVisibleTasks(me: Employee): Promise<Task[]> {
  const [tasks, people] = await Promise.all([listAllTasks(), listEmployees()]);
  if (me.role === "admin") return tasks;
  const team = reportsOf(me, people);
  return tasks.filter((t) => t.assigned_to === me.id || t.assigned_by === me.id || team.has(t.assigned_to));
}

export async function getTaskDetail(id: string): Promise<{ task: Task; updates: TaskUpdate[]; proofs: Proof[] } | null> {
  if (!isSupabaseConfigured) {
    const d = demo();
    const task = d.tasks.find((t) => t.id === id);
    if (!task) return null;
    return {
      task,
      updates: d.updates.filter((u) => u.task_id === id).sort((a, b) => a.at.localeCompare(b.at)),
      proofs: d.proofs.filter((p) => p.task_id === id),
    };
  }
  const sb = supabaseAdmin();
  const [{ data: task }, { data: updates }, { data: proofs }] = await Promise.all([
    sb.from("tasks").select("*").eq("id", id).maybeSingle(),
    sb.from("task_updates").select("*").eq("task_id", id).order("at"),
    sb.from("task_proofs").select("*").eq("task_id", id).order("at"),
  ]);
  if (!task) return null;
  return { task: task as Task, updates: (updates as TaskUpdate[]) ?? [], proofs: (proofs as Proof[]) ?? [] };
}

export async function createTask(input: {
  title: string;
  description: string;
  priority: Priority;
  assigned_by: string;
  assigned_to: string;
  deadline: string;
}): Promise<Task> {
  const assignee = await getEmployee(input.assigned_to);
  const now = new Date().toISOString();
  const row = { ...input, department: assignee?.department ?? "General", status: "not_started" as Status };
  if (!isSupabaseConfigured) {
    const task: Task = { id: `t${uid()}`, ...row, created_at: now, started_at: null, completed_at: null, rating: null, review_comment: null };
    demo().tasks.unshift(task);
    demo().updates.push({ id: uid(), task_id: task.id, from_status: null, to_status: "not_started", by: input.assigned_by, at: now, note: "Task assigned" });
    return task;
  }
  const sb = supabaseAdmin();
  const { data, error } = await sb.from("tasks").insert(row).select().single();
  if (error) throw error;
  await sb.from("task_updates").insert({ task_id: data.id, from_status: null, to_status: "not_started", by: input.assigned_by, note: "Task assigned" });
  return data as Task;
}

export async function changeStatus(taskId: string, to: Status, by: string, note: string | null) {
  const now = new Date().toISOString();
  const detail = await getTaskDetail(taskId);
  if (!detail) throw new Error("Task not found");
  const from = detail.task.status;
  const patch: Partial<Task> = { status: to };
  if (to === "in_progress" && !detail.task.started_at) patch.started_at = now;
  if (to === "completed") patch.completed_at = now;
  if (to === "rework") patch.completed_at = null;
  if (!isSupabaseConfigured) {
    Object.assign(detail.task, patch);
    demo().updates.push({ id: uid(), task_id: taskId, from_status: from, to_status: to, by, at: now, note });
    return detail.task;
  }
  const sb = supabaseAdmin();
  const { data } = await sb.from("tasks").update(patch).eq("id", taskId).select().single();
  await sb.from("task_updates").insert({ task_id: taskId, from_status: from, to_status: to, by, note });
  return data as Task;
}

export async function addProof(taskId: string, kind: ProofKind, url: string, label: string | null, by: string) {
  const row = { task_id: taskId, kind, url, label, by };
  if (!isSupabaseConfigured) {
    demo().proofs.push({ id: uid(), ...row, at: new Date().toISOString() });
    return;
  }
  await supabaseAdmin().from("task_proofs").insert(row);
}

/** Uploads a photo/video to Supabase Storage (bucket "proofs") and returns its public URL. */
export async function uploadProofFile(taskId: string, file: File): Promise<string | null> {
  if (!isSupabaseConfigured || !file || file.size === 0) return null;
  const sb = supabaseAdmin();
  const path = `${taskId}/${Date.now()}-${file.name.replace(/[^\w.-]/g, "_")}`;
  const { error } = await sb.storage.from("proofs").upload(path, file, { contentType: file.type });
  if (error) throw error;
  return sb.storage.from("proofs").getPublicUrl(path).data.publicUrl;
}

export async function reviewTask(taskId: string, rating: number, comment: string, by: string) {
  if (!isSupabaseConfigured) {
    const t = demo().tasks.find((x) => x.id === taskId);
    if (t) Object.assign(t, { rating, review_comment: comment });
    demo().updates.push({ id: uid(), task_id: taskId, from_status: "completed", to_status: "completed", by, at: new Date().toISOString(), note: `Reviewed: ${rating}/5` });
    return;
  }
  const sb = supabaseAdmin();
  await sb.from("tasks").update({ rating, review_comment: comment }).eq("id", taskId);
  await sb.from("task_updates").insert({ task_id: taskId, from_status: "completed", to_status: "completed", by, note: `Reviewed: ${rating}/5` });
}

/* ---------------------------------------------------------- notifications */

export async function logNotification(n: Omit<NotificationLog, "id" | "at">) {
  if (!isSupabaseConfigured) {
    demo().notifications.unshift({ ...n, id: uid(), at: new Date().toISOString() });
    return;
  }
  await supabaseAdmin().from("notification_log").insert(n);
}

export async function listNotifications(limit = 100): Promise<NotificationLog[]> {
  if (!isSupabaseConfigured) return demo().notifications.slice(0, limit);
  const { data } = await supabaseAdmin().from("notification_log").select("*").order("at", { ascending: false }).limit(limit);
  return (data as NotificationLog[]) ?? [];
}
