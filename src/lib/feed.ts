import "server-only";
import type { FeedItem } from "@/components/ActivityFeed";
import { ago } from "./format";
import { all } from "./store";
import type { Employee, Task } from "./types";

const TEXT: Record<string, [string, FeedItem["tone"]]> = {
  assigned: ["assigned a task", "info"], acknowledged: ["acknowledged", "info"], started: ["started work", "info"], subtask_done: ["completed a milestone", "good"],
  update: ["posted an update", "info"], blocked: ["reported a blocker", "bad"], submitted: ["submitted for review", "warn"], approved: ["approved & closed", "good"],
  changes_requested: ["requested changes", "warn"], reopened: ["reopened", "warn"], deadline_changed: ["changed a deadline", "warn"], extension_requested: ["asked for more time", "warn"],
  cancelled: ["cancelled", "bad"], proof_added: ["attached work proof", "good"], document_added: ["added a document", "info"], reassigned: ["reassigned a task", "info"], edited: ["edited a task", "info"],
};

/** Latest activity on the given tasks, for the live feed. */
export async function feedFor(tasks: Task[], people: Employee[], limit = 8): Promise<FeedItem[]> {
  const ids = new Set(tasks.map((t) => t.id));
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const name = new Map(people.map((p) => [p.id, p.name]));
  return (await all("activity"))
    .filter((a) => ids.has(a.task_id))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, limit)
    .map((a) => {
      const t = byId.get(a.task_id)!;
      const [text, tone] = TEXT[a.action] ?? [a.action.replace(/_/g, " "), "info" as const];
      return { id: a.id, who: name.get(a.actor_id) ?? "Someone", text, task: t.title, code: t.code, taskId: t.id, ago: ago(a.at), tone };
    });
}
