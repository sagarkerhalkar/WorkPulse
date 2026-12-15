"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { reworkMessage, taskAssignedMessage, taskCompletedMessage } from "@/lib/jobs";
import { notify } from "@/lib/notify";
import { addProof, canAssign, changeStatus, createTask, getCurrentUser, getEmployee, getTaskDetail, listEmployees, reportsOf, reviewTask, uploadProofFile } from "@/lib/repo";
import type { Priority, ProofKind, Status } from "@/lib/types";

type Result = { error?: string; ok?: string } | null;

async function me() {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  return u;
}

export async function createTaskAction(_: Result, form: FormData): Promise<Result> {
  const user = await me();
  if (!canAssign(user)) return { error: "Only leaders and managers can assign work." };
  const title = String(form.get("title") || "").trim();
  const assignees = form.getAll("assigned_to").map(String).filter(Boolean);
  const deadline = String(form.get("deadline") || "");
  if (!title) return { error: "Give the task a title." };
  if (!assignees.length) return { error: "Choose at least one person." };
  if (!deadline) return { error: "Set a deadline." };

  const people = await listEmployees();
  const allowed = user.role === "admin" ? null : reportsOf(user, people);
  for (const id of assignees) {
    if (allowed && !allowed.has(id) && id !== user.id) return { error: "You can only assign work to people in your team." };
  }

  // deadline input is local time (IST); store as ISO with offset
  const iso = new Date(`${deadline}:00+05:30`).toISOString();
  for (const id of assignees) {
    const task = await createTask({
      title,
      description: String(form.get("description") || ""),
      priority: (String(form.get("priority")) as Priority) || "medium",
      assigned_by: user.id,
      assigned_to: id,
      deadline: iso,
    });
    const to = people.find((p) => p.id === id);
    if (to) await notify(to, taskAssignedMessage(task, user, to));
  }
  revalidatePath("/", "layout");
  redirect(assignees.length === 1 ? "/tasks?created=1" : "/tasks?created=" + assignees.length);
}

export async function updateStatusAction(taskId: string, to: Status, note: string): Promise<Result> {
  const user = await me();
  const d = await getTaskDetail(taskId);
  if (!d) return { error: "Task not found." };
  const isOwner = d.task.assigned_to === user.id;
  const isAssigner = d.task.assigned_by === user.id || user.role === "admin";
  if (to === "rework" && !isAssigner) return { error: "Only the person who assigned this can request rework." };
  if (to !== "rework" && !isOwner && !isAssigner) return { error: "You can't update this task." };
  if (to === "completed" && !d.proofs.length) return { error: "Add proof of work (link, photo or video) before marking it complete." };

  const task = await changeStatus(taskId, to, user.id, note || null);
  if (to === "completed") {
    const boss = await getEmployee(task.assigned_by);
    if (boss) await notify(boss, taskCompletedMessage(task, user));
  }
  if (to === "rework") {
    const doer = await getEmployee(task.assigned_to);
    if (doer) await notify(doer, reworkMessage(task, user, note));
  }
  revalidatePath(`/tasks/${taskId}`);
  revalidatePath("/dashboard");
  return { ok: "Status updated." };
}

export async function addProofAction(_: Result, form: FormData): Promise<Result> {
  const user = await me();
  const taskId = String(form.get("task_id"));
  const kind = String(form.get("kind")) as ProofKind;
  let url = String(form.get("url") || "").trim();
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    if (file.size > 50 * 1024 * 1024) return { error: "File is larger than 50 MB. Share a link instead." };
    url = (await uploadProofFile(taskId, file)) ?? url;
  }
  if (!url) return { error: "Paste a link or choose a file." };
  if (!/^https?:\/\//i.test(url)) return { error: "Links must start with http:// or https://" };
  await addProof(taskId, kind, url, String(form.get("label") || "") || null, user.id);
  revalidatePath(`/tasks/${taskId}`);
  return { ok: "Proof added." };
}

export async function reviewAction(_: Result, form: FormData): Promise<Result> {
  const user = await me();
  const taskId = String(form.get("task_id"));
  const d = await getTaskDetail(taskId);
  if (!d) return { error: "Task not found." };
  if (d.task.assigned_by !== user.id && user.role !== "admin") return { error: "Only the assigner can review this work." };
  const rating = Number(form.get("rating"));
  if (!(rating >= 1 && rating <= 5)) return { error: "Choose a rating from 1 to 5." };
  await reviewTask(taskId, rating, String(form.get("comment") || ""), user.id);
  revalidatePath(`/tasks/${taskId}`);
  return { ok: "Review saved." };
}
