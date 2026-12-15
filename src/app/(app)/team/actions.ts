"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/config";
import { createPerson, deletePerson, getCurrentUser, listAllPeople, updatePerson, type PersonInput } from "@/lib/repo";
import { supabaseServer } from "@/lib/supabase";

type Result = { error?: string; ok?: string } | null;

function readPerson(form: FormData): PersonInput {
  const s = (k: string) => String(form.get(k) ?? "").trim();
  return {
    name: s("name"),
    email: s("email").toLowerCase(),
    username: s("username").toLowerCase() || null,
    role: (s("role") || "employee") as PersonInput["role"],
    title: s("title"),
    department: s("department") || "General",
    manager_id: s("manager_id") || null,
    city: s("city"),
    whatsapp: s("whatsapp") || null,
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
  if (me.role !== "admin") throw new Error("Only admins can manage people.");
  return me;
}

export async function addPersonAction(_: Result, form: FormData): Promise<Result> {
  await requireAdmin();
  const p = readPerson(form);
  const password = String(form.get("password") ?? "");
  const err = validate(p, password, isSupabaseConfigured);
  if (err) return { error: err };
  if (p.whatsapp) p.whatsapp = p.whatsapp.replace(/\s/g, "");
  try {
    await createPerson(p, password);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/team");
  redirect("/team?added=1");
}

export async function editPersonAction(_: Result, form: FormData): Promise<Result> {
  await requireAdmin();
  const id = String(form.get("id"));
  const p = readPerson(form);
  const password = String(form.get("password") ?? "");
  const err = validate(p, password, false);
  if (err) return { error: err };
  if (p.manager_id === id) return { error: "A person can't report to themselves." };
  const active = form.get("active") === "on";
  const me = await getCurrentUser();
  if (me?.id === id && (!active || p.role !== "admin")) return { error: "You can't remove your own admin access. Ask another admin to do it." };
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
  const admins = (await listAllPeople()).filter((p) => p.role === "admin" && p.active);
  if (admins.length === 1 && admins[0].id === id) return { error: "This is the only admin. Make someone else an admin first." };
  try {
    await deletePerson(id);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/team");
  redirect("/team?deleted=1");
}
