"use server";

import { revalidatePath } from "next/cache";
import { channels } from "@/lib/config";
import { runEscalations, runWeeklyReport } from "@/lib/jobs";
import { notify } from "@/lib/notify";
import { canManagePeople, isSuper } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/people";
import { all, update } from "@/lib/store";

export async function markAllReadAction() {
  const me = await getCurrentUser();
  if (!me) return;
  const now = new Date().toISOString();
  for (const n of await all("notification_log", { employee_id: me.id, channel: "app" })) if (!n.read_at) await update("notification_log", n.id, { read_at: now });
  revalidatePath("/", "layout");
}


type Result = { ok?: string; error?: string };

/** Sends a test message to yourself on every channel, so you can see exactly what arrives. */
export async function sendTestAction(): Promise<Result> {
  const me = await getCurrentUser();
  if (!me) return { error: "Sign in first." };
  await notify(
    me,
    { kind: "test", subject: "Test from Command Centre", text: `Hi ${me.name.split(" ")[0]}, this is a test notification. If you can read this, the channel works.`, whatsappTemplate: { name: "hello_world", params: [] } },
    ["email", "whatsapp", "telegram"],
  );
  revalidatePath("/notifications");
  const on = (["email", "whatsapp", "telegram"] as const).filter((c) => channels[c]);
  return { ok: on.length ? `Sent to your inbox and ${on.join(", ")}. Check the Delivery log tab for the result of each channel.` : "Sent to your in-app inbox. Email, WhatsApp and Telegram show as 'skipped' until their API keys are added." };
}

/** Runs the hourly reminder/escalation check (or the Monday report) immediately, for testing. */
export async function runJobAction(job: "escalations" | "weekly"): Promise<Result> {
  const me = await getCurrentUser();
  if (!me || !(isSuper(me) || canManagePeople(me))) return { error: "Only the CEO's Office or the IT admin can run this." };
  const r = job === "weekly" ? await runWeeklyReport() : await runEscalations();
  revalidatePath("/", "layout");
  const detail = Object.entries(r).map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`).join(" · ");
  return { ok: `${job === "weekly" ? "Monday report" : "Reminder check"} done. ${detail || "Nothing was due."} Repeats are skipped automatically.` };
}
