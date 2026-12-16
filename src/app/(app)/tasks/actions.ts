"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { saveProofFile } from "@/lib/files";
import { fromLocalIST } from "@/lib/format";
import { getCurrentUser } from "@/lib/people";
import * as T from "@/lib/tasks";
import type { Employee, LinkRef, Priority } from "@/lib/types";

export type Result = { error?: string; ok?: string } | null;

async function me(): Promise<Employee> {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  return u;
}

/** Runs a workflow step, turns permission errors into friendly messages, refreshes the screens. */
async function run(taskId: string, fn: (u: Employee) => Promise<unknown>, ok: string): Promise<Result> {
  try {
    await fn(await me());
  } catch (e) {
    if (e instanceof T.Denied) return { error: e.message };
    if ((e as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw e;
    console.error(e);
    return { error: "Something went wrong. Please try again." };
  }
  revalidatePath(`/tasks/${taskId}`);
  revalidatePath("/dashboard");
  revalidatePath("/tasks");
  return { ok };
}

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const url = (u: string) => (/^https?:\/\//i.test(u) ? u : null);

export async function createTaskAction(_: Result, form: FormData): Promise<Result> {
  const u = await me();
  const title = str(form, "title");
  const assignee = str(form, "assignee_id");
  const deadline = str(form, "deadline");
  if (!title) return { error: "Give the task a title." };
  if (!assignee) return { error: "Choose the primary assignee (one accountable owner)." };
  if (!deadline) return { error: "Set a deadline." };
  const subTitles = form.getAll("sub_title").map(String);
  const subDates = form.getAll("sub_deadline").map(String);
  const docLabels = form.getAll("doc_label").map(String);
  const docUrls = form.getAll("doc_url").map(String);
  const documents: LinkRef[] = [];
  for (let i = 0; i < docUrls.length; i++) {
    const link = url(docUrls[i].trim());
    if (docUrls[i].trim() && !link) return { error: "Document links must start with https://" };
    if (link) documents.push({ label: docLabels[i]?.trim() || "Reference", url: link });
  }
  let created;
  try {
    created = await T.createTask(u, {
      title,
      description: str(form, "description"),
      assignee_id: assignee,
      collaborators: form.getAll("collaborators").map(String).filter(Boolean),
      reviewer_id: str(form, "reviewer_id") || null,
      priority: (str(form, "priority") || "medium") as Priority,
      start_date: str(form, "start_date") ? fromLocalIST(str(form, "start_date")) : null,
      deadline: fromLocalIST(deadline),
      meeting_id: str(form, "meeting_id") || null,
      subtasks: subTitles.map((t, i) => ({ title: t.trim(), deadline: subDates[i] ? fromLocalIST(subDates[i]) : null })).filter((s) => s.title),
      documents,
      dependencies: form.getAll("dependencies").map(String).filter(Boolean),
      proof_required: str(form, "proof") !== "optional",
      google_calendar: form.get("google_calendar") === "on",
    });
  } catch (e) {
    if (e instanceof T.Denied) return { error: e.message };
    console.error(e);
    return { error: "Couldn't create the task. Please try again." };
  }
  revalidatePath("/", "layout");
  const meeting = str(form, "meeting_id");
  redirect(meeting && str(form, "back") === "meeting" ? `/meetings/${meeting}?added=${created.code}` : `/tasks?created=${created.code}`);
}

export const acknowledgeAction = async (id: string) => run(id, (u) => T.acknowledge(u, id), "Acknowledged. The CEO's Office can see you've received it.");
export const startAction = async (id: string) => run(id, (u) => T.startWork(u, id), "Marked as in progress.");
export const toggleSubtaskAction = async (id: string, sub: string, done: boolean) => run(id, (u) => T.toggleSubtask(u, id, sub, done), done ? "Milestone completed." : "Milestone reopened.");
export const addSubtaskAction = async (id: string, title: string, deadline: string) =>
  run(id, (u) => { if (!title.trim()) throw new T.Denied("Enter the milestone."); return T.addSubtask(u, id, title.trim(), deadline ? fromLocalIST(deadline) : null); }, "Milestone added.");
export const updateAction = async (id: string, note: string) => run(id, (u) => { if (!note.trim()) throw new T.Denied("Write an update first."); return T.addUpdate(u, id, note.trim()); }, "Update posted.");
export const blockerAction = async (id: string, note: string) => run(id, (u) => { if (!note.trim()) throw new T.Denied("Describe what's blocking you."); return T.reportBlocker(u, id, note.trim()); }, "Blocker reported. Your reviewer and the CEO's Office were notified.");
export const holdAction = async (id: string, hold: boolean, note: string) => run(id, (u) => T.setHold(u, id, hold, note), hold ? "Task put on hold." : "Task resumed.");
export const submitAction = async (id: string, label: string, link: string, delay: string) =>
  run(id, (u) => {
    if (link.trim() && !url(link.trim())) throw new T.Denied("The deliverable link must start with https://");
    return T.submitForReview(u, id, link.trim() ? { label: label.trim() || "Final deliverable", url: link.trim() } : null, delay);
  }, "Submitted for review. Your reviewer has been notified.");
export const approveAction = async (id: string, note: string) => run(id, (u) => T.approve(u, id, note), "Approved and closed.");
export const changesAction = async (id: string, note: string) => run(id, (u) => T.requestChanges(u, id, note), "Sent back to the assignee.");
export const cancelAction = async (id: string, reason: string) => run(id, (u) => T.cancelTask(u, id, reason), "Task cancelled.");
export const deadlineAction = async (id: string, local: string, reason: string) =>
  run(id, (u) => { if (!local) throw new T.Denied("Pick the new deadline."); return T.changeDeadline(u, id, fromLocalIST(local), reason); }, "Deadline changed. The original deadline is kept on record.");
export const extensionAction = async (id: string, local: string, reason: string) =>
  run(id, (u) => { if (!local) throw new T.Denied("Pick the date you need."); return T.requestExtension(u, id, fromLocalIST(local), reason); }, "Extension requested. The CEO's Office will decide.");
export const decideExtensionAction = async (id: string, reqId: string, approve: boolean, note: string) =>
  run(id, (u) => T.decideExtension(u, reqId, approve, note), approve ? "Extension approved." : "Extension rejected.");
export const documentAction = async (id: string, label: string, link: string) =>
  run(id, (u) => { const ok = url(link.trim()); if (!ok) throw new T.Denied("Links must start with https://"); return T.addDocument(u, id, { label: label.trim() || "Reference", url: ok }); }, "Document added.");
export const editTaskAction = async (id: string, e: T.TaskEdit) => run(id, (u) => T.editTask(u, id, e), "Task updated.");

/** Submit for review with an optional link, an optional uploaded file and an optional note. */
export async function submitFormAction(form: FormData): Promise<Result> {
  const id = String(form.get("id"));
  const label = str(form, "label");
  const link = str(form, "link");
  const delay = str(form, "delay");
  const note = str(form, "note");
  const file = form.get("file");
  return run(id, async (u) => {
    if (link && !url(link)) throw new T.Denied("The link must start with https://");
    const proofs: LinkRef[] = [];
    if (file instanceof File && file.size > 0) {
      try {
        const saved = await saveProofFile(id, file);
        proofs.push({ label: label || saved.name, url: saved.url });
      } catch (e) {
        throw new T.Denied((e as Error).message);
      }
    }
    if (link) proofs.push({ label: label || "Work proof", url: link });
    for (const p of proofs.slice(1)) await T.addDeliverable(u, id, p);
    await T.submitForReview(u, id, proofs[0] ?? null, delay);
    if (note) await T.addUpdate(u, id, `Completion note: ${note}`);
  }, "Submitted for review. Your reviewer has been notified.");
}

/** Attach work proof (link or file) at any time before submitting. */
export async function proofFormAction(form: FormData): Promise<Result> {
  const id = String(form.get("id"));
  const label = str(form, "label");
  const link = str(form, "link");
  const file = form.get("file");
  return run(id, async (u) => {
    if (file instanceof File && file.size > 0) {
      let saved;
      try {
        saved = await saveProofFile(id, file);
      } catch (e) {
        throw new T.Denied((e as Error).message);
      }
      await T.addDeliverable(u, id, { label: label || saved.name, url: saved.url });
    } else if (link) {
      if (!url(link)) throw new T.Denied("The link must start with https://");
      await T.addDeliverable(u, id, { label: label || "Work proof", url: link });
    } else throw new T.Denied("Choose a file or paste a link.");
  }, "Work proof attached.");
}
