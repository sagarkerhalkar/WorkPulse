"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/config";
import { DEMO_COOKIE, resolveLoginEmail } from "@/lib/people";
import { one } from "@/lib/store";
import { supabaseServer } from "@/lib/supabase";

const demoCookie = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 24 * 7 };

export async function signIn(_: unknown, form: FormData) {
  const next = String(form.get("next") || "/dashboard");
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  if (!isSupabaseConfigured) {
    (await cookies()).set(DEMO_COOKIE, String(form.get("demoUser")), demoCookie);
    redirect(safeNext);
  }
  const email = await resolveLoginEmail(String(form.get("login") ?? ""));
  if (!email) return { error: "Username or password is incorrect." };
  const { error } = await (await supabaseServer()).auth.signInWithPassword({ email, password: String(form.get("password")) });
  if (error) return { error: "Username or password is incorrect." };
  redirect(safeNext);
}

/** Demo only: the "Preview as" switcher from the concept prototype. */
export async function switchDemoUser(id: string) {
  if (isSupabaseConfigured) return;
  if (await one("employees", id)) (await cookies()).set(DEMO_COOKIE, id, demoCookie);
}

export async function signOut() {
  if (!isSupabaseConfigured) (await cookies()).delete(DEMO_COOKIE);
  else await (await supabaseServer()).auth.signOut();
  redirect("/login");
}
