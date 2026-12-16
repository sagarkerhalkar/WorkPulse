"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/config";
import { createDepartment, deleteDepartment, DeptError, updateDepartment } from "@/lib/departments";
import { canManagePeople, isSuper } from "@/lib/permissions";
import { createPerson, deletePerson, getCurrentUser, listAllPeople, updatePerson, type PersonInput } from "@/lib/people";
import type { Employee } from "@/lib/types";
import { supabaseServer } from "@/lib/supabase";

type Result = { error?: string; ok?: string } | null;

function readPerson(form: FormData): PersonInput {
  const s = (k: string) => String(form.get(k) ?? "").trim();
  return {
    name: s("name"),
    email: s("email").toLowerCase(),
    username: s("username").toLowerCase() || null,
    role: (s("role") || "member") as PersonInput["role"],
    tech_admin: form.get("tech_admin") === "on",
    title: s("title"),
    department: s("department") || "General",
    manager_id: s("manager_id") || null,
    city: s("city"),
    whatsapp: s("whatsapp") || null,
    telegram_chat_id: s("telegram_chat_id") || null,
  };
}

function validate(p: PersonInput, password: string, requirePassword: boolean): string | null {
  if (!p.name) return "Enter the person's name.";
  if (!/^\S+@\S+\.\S+$/.test(p.email)) return "Enter a valid email.";
  if (p.username && !/^[a-z0-9._-]{3,30}$/.test(p.username)) return "Username: 3–30 characters, only letters, numbers, dot, dash or underscore.";
  if ((requirePassword || password) && password.length < 8) return "Password must be at least 8 characters.";
  if (p.whatsapp && !/^\+\d{8,15}$/.test(p.whatsapp.replace(/\s/g, ""))) return "WhatsApp number must be in +91XXXXXXXXXX format.";
  return null;
}

async function requireAdmin() {
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  if (!canManagePeople(me)) throw new Error("Only the CEO's Office or the IT admin can manage people.");
  return me;
}

/** Only a Super Admin can create, edit or grant Super Admin access (stops privilege escalation). */
function guardSuper(me: Employee, target: { role: string; tech_admin?: boolean } | null, p: PersonInput): string | null {
  if (isSuper(me)) return null;
  if (p.role === "super_admin" || target?.role === "super_admin") return "Only a Super Admin can grant or change Super Admin access.";
  if (p.tech_admin && !target?.tech_admin) return "Only a Super Admin can grant technical admin rights.";
  return null;
}

export async function addPersonAction(_: Result, form: FormData): Promise<Result> {
  const me = await requireAdmin();
  const p = readPerson(form);
  const g = guardSuper(me, null, p);
  if (g) return { error: g };
  const password = String(form.get("password") ?? "");
  const err = validate(p, password, isSupabaseConfigured);
  if (err) return { error: err };
  if (p.whatsapp) p.whatsapp = p.whatsapp.replace(/\s/g, "");
  let renamed: string[] = [];
  try {
    renamed = (await createPerson(p, password)).renamedOld ?? [];
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/team");
  redirect(`/team?added=1${renamed.length ? `&renamed=${encodeURIComponent(renamed.join(", "))}` : ""}`);
}

export async function editPersonAction(_: Result, form: FormData): Promise<Result> {
  const admin = await requireAdmin();
  const id = String(form.get("id"));
  const p = readPerson(form);
  const target = (await listAllPeople()).find((x) => x.id === id) ?? null;
  if (!isSuper(admin) && target?.tech_admin && !p.tech_admin && target.id !== admin.id) return { error: "Only a Super Admin can remove technical admin rights." };
  const g = guardSuper(admin, target, p);
  if (g) return { error: g };
  const password = String(form.get("password") ?? "");
  const err = validate(p, password, false);
  if (err) return { error: err };
  if (p.manager_id === id) return { error: "A person can't report to themselves." };
  const active = form.get("active") === "on";
  const me = await getCurrentUser();
  if (me?.id === id && (!active || (isSuper(me) && p.role !== "super_admin") || (me.tech_admin && !p.tech_admin))) return { error: "You can't remove your own access. Ask another admin to do it." };
  if (p.whatsapp) p.whatsapp = p.whatsapp.replace(/\s/g, "");
  try {
    await updatePerson(id, { ...p, active }, password || undefined);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/team");
  return { ok: password ? "Saved. The new password works from now on." : "Saved." };
}

export async function changeMyPasswordAction(_: Result, form: FormData): Promise<Result> {
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  const pw = String(form.get("password") ?? "");
  if (pw.length < 8) return { error: "Password must be at least 8 characters." };
  if (pw !== String(form.get("confirm") ?? "")) return { error: "The two passwords don't match." };
  if (!isSupabaseConfigured) return { ok: "Demo mode: passwords aren't used until the database is connected." };
  const { error } = await (await supabaseServer()).auth.updateUser({ password: pw });
  if (error) return { error: error.message };
  return { ok: "Password changed." };
}

export async function deletePersonAction(id: string): Promise<Result> {
  const me = await requireAdmin();
  if (me.id === id) return { error: "You can't delete your own account." };
  const everyone = await listAllPeople();
  const target = everyone.find((p) => p.id === id);
  if (target?.role === "super_admin" && !isSuper(me)) return { error: "Only a Super Admin can delete a Super Admin." };
  const admins = everyone.filter((p) => p.role === "super_admin" && p.active);
  if (admins.length === 1 && admins[0].id === id) return { error: "This is the only Super Admin. Make someone else a Super Admin first." };
  try {
    await deletePerson(id);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/team");
  redirect("/team?deleted=1");
}

/* ------------------------------------------------------------- departments */

async function deptRun(fn: (me: Employee) => Promise<unknown>, ok: string): Promise<Result> {
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  try {
    await fn(me);
  } catch (e) {
    if (e instanceof DeptError) return { error: e.message };
    throw e;
  }
  revalidatePath("/team");
  return { ok };
}
export const createDepartmentAction = async (name: string, head: string) => deptRun((me) => createDepartment(me, name, head || null), "Department created.");
export const updateDepartmentAction = async (id: string, name: string, head: string) => deptRun((me) => updateDepartment(me, id, name, head || null), "Department saved.");
export const deleteDepartmentAction = async (id: string) => deptRun((me) => deleteDepartment(me, id), "Department deleted.");

/** Quick disable/enable from the people list. Disabling revokes sign-in; all history stays. */
export async function setActiveAction(id: string, active: boolean): Promise<Result> {
  const me = await requireAdmin();
  if (me.id === id) return { error: "You can't disable your own account." };
  const everyone = await listAllPeople();
  const target = everyone.find((p) => p.id === id);
  if (!target) return { error: "Person not found." };
  if (target.role === "super_admin" && !isSuper(me)) return { error: "Only a Super Admin can disable a Super Admin." };
  if (!active && target.role === "super_admin" && everyone.filter((p) => p.role === "super_admin" && p.active).length === 1) return { error: "This is the only Super Admin." };
  if (active) {
    const clash = everyone.find((p) => p.active && p.id !== id && (p.email.toLowerCase() === target.email.toLowerCase() || (p.username && p.username === target.username)));
    if (clash) return { error: `${clash.name} already uses this email or username. Edit this account first.` };
  }
  try {
    await updatePerson(id, { active });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/team");
  return { ok: active ? `${target.name} can sign in again.` : `${target.name} is disabled. Their history is kept.` };
}
