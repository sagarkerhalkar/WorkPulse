"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/config";
import { DEMO_COOKIE, resolveLoginEmail } from "@/lib/repo";
import { supabaseServer } from "@/lib/supabase";

export async function signIn(_: unknown, form: FormData) {
  const next = String(form.get("next") || "/dashboard");
  if (!isSupabaseConfigured) {
    (await cookies()).set(DEMO_COOKIE, String(form.get("demoUser")), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
    redirect(next);
  }
  const sb = await supabaseServer();
  const email = await resolveLoginEmail(String(form.get("login") ?? ""));
  if (!email) return { error: "Username or password is incorrect." };
  const { error } = await sb.auth.signInWithPassword({ email, password: String(form.get("password")) });
  if (error) return { error: "Username or password is incorrect." };
  redirect(next);
}

export async function signOut() {
  if (!isSupabaseConfigured) (await cookies()).delete(DEMO_COOKIE);
  else await (await supabaseServer()).auth.signOut();
  redirect("/login");
}
