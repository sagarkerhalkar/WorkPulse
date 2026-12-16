"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fromLocalIST } from "@/lib/format";
import { getCurrentUser } from "@/lib/people";
import { createMeeting, Denied } from "@/lib/tasks";

export async function createMeetingAction(_: { error?: string } | null, form: FormData): Promise<{ error?: string } | null> {
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  const s = (k: string) => String(form.get(k) ?? "").trim();
  if (!s("title")) return { error: "Give the meeting a title." };
  if (!s("held_at")) return { error: "Set the meeting date and time." };
  const link = s("minutes_link");
  if (link && !/^https?:\/\//i.test(link)) return { error: "The minutes link must start with https://" };
  let id: string;
  try {
    const m = await createMeeting(me, {
      title: s("title"),
      held_at: fromLocalIST(s("held_at")),
      chair_id: s("chair_id") || me.id,
      attendees: form.getAll("attendees").map(String),
      agenda: s("agenda"),
      decisions: s("decisions"),
      minutes: s("minutes"),
      minutes_link: link || null,
    });
    id = m.id;
  } catch (e) {
    if (e instanceof Denied) return { error: e.message };
    throw e;
  }
  revalidatePath("/meetings");
  redirect(`/meetings/${id}?created=1`);
}
