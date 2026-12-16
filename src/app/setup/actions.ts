"use server";

import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/config";
import { countPeople, createPerson } from "@/lib/people";
import { supabaseServer } from "@/lib/supabase";

/** One-time: creates the very first admin (the CEO). Locked forever once anyone exists. */
export async function setupAdminAction(_: unknown, form: FormData): Promise<{ error?: string } | null> {
  if (!isSupabaseConfigured) return { error: "Connect the database first (see README, step 3a)." };
  if ((await countPeople()) > 0) return { error: "Setup is already done. Sign in instead." };
  const s = (k: string) => String(form.get(k) ?? "").trim();
  const email = s("email").toLowerCase();
  const username = s("username").toLowerCase() || null;
  const password = String(form.get("password") ?? "");
  if (!s("name")) return { error: "Enter your name." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a valid email." };
  if (username && !/^[a-z0-9._-]{3,30}$/.test(username)) return { error: "Username: 3–30 letters, numbers, dot, dash or underscore." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== String(form.get("confirm") ?? "")) return { error: "The two passwords don't match." };
  try {
    await createPerson({ name: s("name"), email, username, role: "super_admin", tech_admin: true, title: s("title") || "CEO & Co-founder", department: "CEO's Office", manager_id: null, city: s("city"), whatsapp: null }, password);
  } catch (e) {
    return { error: (e as Error).message };
  }
  const sb = await supabaseServer();
  await sb.auth.signInWithPassword({ email, password });
  redirect("/team?added=1");
}
