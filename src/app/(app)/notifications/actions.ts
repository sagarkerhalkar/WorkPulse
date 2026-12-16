"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/people";
import { all, update } from "@/lib/store";

export async function markAllReadAction() {
  const me = await getCurrentUser();
  if (!me) return;
  const now = new Date().toISOString();
  for (const n of await all("notification_log", { employee_id: me.id, channel: "app" })) if (!n.read_at) await update("notification_log", n.id, { read_at: now });
  revalidatePath("/", "layout");
}
