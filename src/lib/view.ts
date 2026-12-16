import "server-only";
import type { CardTask } from "@/components/TaskCard";
import { listAllPeople } from "./people";
import { all } from "./store";
import type { Task } from "./types";

/** Turns tasks into the light objects the cards need (owner name, subtask counts, meeting title). */
export async function toCards(tasks: Task[]): Promise<CardTask[]> {
  const [people, subs, meetings] = await Promise.all([listAllPeople(), all("subtasks"), all("meetings")]);
  const name = new Map(people.map((p) => [p.id, p.name]));
  const mt = new Map(meetings.map((m) => [m.id, m.title]));
  const count = new Map<string, [number, number]>();
  for (const s of subs) {
    const c = count.get(s.task_id) ?? [0, 0];
    count.set(s.task_id, [c[0] + (s.done ? 1 : 0), c[1] + 1]);
  }
  return tasks.map((t) => ({
    id: t.id, code: t.code, title: t.title, status: t.status, priority: t.priority, deadline: t.deadline, department: t.department, extension_count: t.extension_count, assignee_id: t.assignee_id, meeting_id: t.meeting_id,
    owner: name.get(t.assignee_id) ?? "—", done: count.get(t.id)?.[0] ?? 0, subs: count.get(t.id)?.[1] ?? 0, meeting: t.meeting_id ? mt.get(t.meeting_id) ?? null : null,
  }));
}
