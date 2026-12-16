import "server-only";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "./config";
import { all, insert, one, remove, update } from "./store";
import { supabaseAdmin, supabaseServer } from "./supabase";
import type { Employee } from "./types";

export const DEMO_COOKIE = "cc_demo_user";

export async function getCurrentUser(): Promise<Employee | null> {
  if (!isSupabaseConfigured) {
    const id = (await cookies()).get(DEMO_COOKIE)?.value;
    if (!id) return null;
    const e = await one("employees", id);
    return e?.active ? e : null;
  }
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const { data: emp } = await supabaseAdmin().from("employees").select("*").eq("auth_user_id", data.user.id).eq("active", true).maybeSingle();
  return (emp as Employee) ?? null;
}

/** Active people, sorted by name. */
export async function listPeople(): Promise<Employee[]> {
  return (await all("employees", { active: true })).sort((a, b) => a.name.localeCompare(b.name));
}
/** Everyone including deactivated (history and admin screens). */
export async function listAllPeople(): Promise<Employee[]> {
  return (await all("employees")).sort((a, b) => a.name.localeCompare(b.name));
}
export async function countPeople() {
  return (await all("employees")).length;
}

/** Login accepts a username or an email. */
export async function resolveLoginEmail(idOrEmail: string): Promise<string | null> {
  const v = idOrEmail.trim().toLowerCase();
  if (v.includes("@")) return v;
  return (await listPeople()).find((e) => e.username === v)?.email ?? null;
}

export type PersonInput = Pick<Employee, "name" | "email" | "username" | "role" | "tech_admin" | "title" | "department" | "manager_id" | "city" | "whatsapp"> & { telegram_chat_id?: string | null };

/** Creates the login (with the password the admin chooses) and the profile. */
/**
 * If a DISABLED account uses the same email, username or name as a new person, rename the old
 * account with a number ("Amit (1)", "amit-1", "amit+1@…") so the returning or new person
 * gets a clean active account and the old record keeps its full history. Active accounts are never renamed.
 */
async function freeUpFromDisabled(input: PersonInput, everyone: Employee[]): Promise<string[]> {
  const same = (a?: string | null, b?: string | null) => Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());
  const clashes = everyone.filter((e) => !e.active && (same(e.email, input.email) || same(e.username, input.username) || same(e.name, input.name)));
  const renamed: string[] = [];
  for (const old of clashes) {
    const taken = (n: number) => {
      const [local, domain] = old.email.split("@");
      const email = `${local.replace(/\+\d+$/, "")}+${n}@${domain}`.toLowerCase();
      const username = old.username ? `${old.username.replace(/-\d+$/, "")}-${n}` : null;
      const clash = everyone.some((e) => e.id !== old.id && (same(e.email, email) || (username && same(e.username, username)))) || same(input.email, email) || same(input.username, username);
      return clash ? null : { email, username, name: `${old.name.replace(/ \(\d+\)$/, "")} (${n})` };
    };
    let n = 1;
    let next = taken(n);
    while (!next && n < 99) next = taken(++n);
    if (!next) continue;
    await updatePerson(old.id, { name: next.name, email: next.email, username: next.username });
    Object.assign(old, next);
    renamed.push(next.name);
  }
  return renamed;
}

/** Creates the login (with the password the admin chooses) and the profile. */
export async function createPerson(input: PersonInput, password: string): Promise<Employee & { renamedOld?: string[] }> {
  const everyone = await listAllPeople();
  const active = everyone.filter((e) => e.active);
  if (active.some((e) => e.email.toLowerCase() === input.email.toLowerCase())) throw new Error("An active person already uses this email.");
  if (input.username && active.some((e) => e.username === input.username)) throw new Error("This username is already taken by an active person.");
  const renamedOld = await freeUpFromDisabled(input, everyone);
  const base = { ...input, telegram_chat_id: input.telegram_chat_id ?? null, active: true, joined_at: new Date().toISOString().slice(0, 10) };
  if (!isSupabaseConfigured) return { ...(await insert("employees", base)), renamedOld };
  const sb = supabaseAdmin();
  const { data: auth, error } = await sb.auth.admin.createUser({ email: input.email, password, email_confirm: true, user_metadata: { name: input.name } });
  if (error) throw new Error(error.message);
  const { data, error: e2 } = await sb.from("employees").insert({ ...base, auth_user_id: auth.user.id }).select().single();
  if (e2) {
    await sb.auth.admin.deleteUser(auth.user.id); // roll back
    throw new Error(e2.message);
  }
  return { ...(data as Employee), renamedOld };
}

export async function updatePerson(id: string, patch: Partial<PersonInput> & { active?: boolean }, newPassword?: string) {
  await update("employees", id, patch);
  if (!isSupabaseConfigured) return;
  const sb = supabaseAdmin();
  const { data: row } = await sb.from("employees").select("auth_user_id").eq("id", id).single();
  if (!row?.auth_user_id) return;
  const authPatch: { password?: string; email?: string; ban_duration?: string } = {};
  if (newPassword) authPatch.password = newPassword;
  if (patch.email) authPatch.email = patch.email; // admin change: no confirmation mail
  if (patch.active === false) authPatch.ban_duration = "876000h"; // revokes access
  if (patch.active === true) authPatch.ban_duration = "none";
  if (Object.keys(authPatch).length) {
    const { error } = await sb.auth.admin.updateUserById(row.auth_user_id, authPatch);
    if (error) throw new Error(error.message);
  }
}

/** Permanent delete is allowed only for people with no task history (restricted deletion). */
export async function deletePerson(id: string) {
  const tasks = await all("tasks");
  if (tasks.some((t) => t.assignee_id === id || t.assigned_by === id || t.reviewer_id === id || t.collaborators.includes(id))) {
    throw new Error("This person appears in task history, so they can't be deleted. Untick Active instead: access is revoked and records stay intact.");
  }
  for (const e of await all("employees", { manager_id: id })) await update("employees", e.id, { manager_id: null });
  let authId: string | null = null;
  if (isSupabaseConfigured) {
    const { data } = await supabaseAdmin().from("employees").select("auth_user_id").eq("id", id).maybeSingle();
    authId = data?.auth_user_id ?? null;
  }
  await remove("employees", id);
  if (authId) await supabaseAdmin().auth.admin.deleteUser(authId);
}

export async function linkTelegram(employeeId: string, chatId: string) {
  await update("employees", employeeId, { telegram_chat_id: chatId });
}

/** Everyone who reports to this person, directly or indirectly. */
export function reportsOf(me: Pick<Employee, "id">, people: Employee[]): Set<string> {
  const out = new Set<string>();
  const walk = (id: string) =>
    people.filter((e) => e.manager_id === id).forEach((e) => {
      if (!out.has(e.id)) {
        out.add(e.id);
        walk(e.id);
      }
    });
  walk(me.id);
  return out;
}
