import "server-only";
import { canManagePeople } from "./permissions";
import { all, insert, one, remove, update } from "./store";
import type { Department, Employee } from "./types";

export class DeptError extends Error {}

export async function listDepartments(): Promise<Department[]> {
  return (await all("departments")).sort((a, b) => a.name.localeCompare(b.name));
}

/** Department names for pickers: the registered list plus any legacy names still used by people. */
export async function departmentNames(): Promise<string[]> {
  const [d, people] = await Promise.all([listDepartments(), all("employees")]);
  return [...new Set([...d.map((x) => x.name), ...people.map((p) => p.department)])].filter(Boolean).sort();
}

function guard(me: Employee) {
  if (!canManagePeople(me)) throw new DeptError("Only the CEO's Office or the IT admin can manage departments.");
}

export async function createDepartment(me: Employee, name: string, head_id: string | null) {
  guard(me);
  const n = name.trim();
  if (n.length < 2) throw new DeptError("Enter a department name.");
  if ((await listDepartments()).some((d) => d.name.toLowerCase() === n.toLowerCase())) throw new DeptError("That department already exists.");
  return insert("departments", { name: n, head_id, created_at: new Date().toISOString() });
}

/** Renaming also updates everyone in the department and their tasks, so reports stay consistent. */
export async function updateDepartment(me: Employee, id: string, name: string, head_id: string | null) {
  guard(me);
  const d = await one("departments", id);
  if (!d) throw new DeptError("Department not found.");
  const n = name.trim();
  if (n.length < 2) throw new DeptError("Enter a department name.");
  if (n !== d.name && (await listDepartments()).some((x) => x.id !== id && x.name.toLowerCase() === n.toLowerCase())) throw new DeptError("Another department already has that name.");
  await update("departments", id, { name: n, head_id });
  if (n !== d.name) {
    for (const e of await all("employees", { department: d.name })) await update("employees", e.id, { department: n });
    for (const t of await all("tasks", { department: d.name })) await update("tasks", t.id, { department: n });
  }
}

export async function deleteDepartment(me: Employee, id: string) {
  guard(me);
  const d = await one("departments", id);
  if (!d) throw new DeptError("Department not found.");
  const members = (await all("employees", { department: d.name })).filter((e) => e.active);
  if (members.length) throw new DeptError(`Move the ${members.length} people in ${d.name} to another department first.`);
  await remove("departments", id);
}
