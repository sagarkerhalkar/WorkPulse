"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fromLocalIST } from "@/lib/format";
import { getCurrentUser } from "@/lib/people";
import { createMeeting, Denied, updateMinutes } from "@/lib/tasks";

type R = { error?: string; ok?: string } | null;
const httpsOk = (u: string) => !u || /^https?:\/\//i.test(u);

export async function createMeetingAction(_: R, form: FormData): Promise<R> {
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  const s = (k: string) => String(form.get(k) ?? "").trim();
  if (!s("title")) return { error: "Give the meeting a title." };
  if (!s("held_at")) return { error: "Set the date and time." };
  if (!httpsOk(s("minutes_link"))) return { error: "The minutes link must start with https://" };
  const start = fromLocalIST(s("held_at"));
  const minutes = Number(s("duration") || 60);
  let id: string;
  let calErr: string | null;
  try {
    const r = await createMeeting(me, {
      title: s("title"),
      held_at: start,
      ends_at: new Date(+new Date(start) + minutes * 60_000).toISOString(),
      location: s("location") || null,
      chair_id: s("chair_id") || me.id,
      attendees: form.getAll("attendees").map(String),
      agenda: s("agenda"),
      decisions: s("decisions"),
      minutes: s("minutes"),
      minutes_link: s("minutes_link") || null,
      google: form.get("google") === "on",
      meet: form.get("meet") === "on",
    });
    id = r.meeting.id;
    calErr = r.calendarError;
  } catch (e) {
    if (e instanceof Denied) return { error: e.message };
    throw e;
  }
  revalidatePath("/meetings");
  redirect(`/meetings/${id}?created=1${calErr ? `&calerr=${encodeURIComponent(calErr)}` : ""}`);
}

export async function minutesAction(id: string, decisions: string, minutes: string, link: string): Promise<R> {
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  if (!httpsOk(link.trim())) return { error: "The link must start with https://" };
  try {
    await updateMinutes(me, id, { decisions, minutes, minutes_link: link.trim() || null });
  } catch (e) {
    if (e instanceof Denied) return { error: e.message };
    throw e;
  }
  revalidatePath(`/meetings/${id}`);
  return { ok: "Minutes saved." };
}
