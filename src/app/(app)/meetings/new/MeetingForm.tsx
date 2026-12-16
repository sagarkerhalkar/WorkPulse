"use client";

import { Save } from "lucide-react";
import { useActionState, useState } from "react";
import { createMeetingAction } from "../actions";

type P = { id: string; name: string; sub: string; core: boolean };

function nowLocal() {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
  const g = (t: string) => p.find((x) => x.type === t)?.value;
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour") === "24" ? "00" : g("hour")}:00`;
}

export default function MeetingForm({ me, people, google }: { me: string; people: P[]; google: boolean }) {
  const [state, action, pending] = useActionState(createMeetingAction, null);
  const [att, setAtt] = useState<string[]>(people.filter((p) => p.core).map((p) => p.id));
  return (
    <form action={action} className="glass space-y-4 p-4 md:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label" htmlFor="title">Meeting title *</label><input id="title" name="title" required defaultValue="Core Team Review Meeting" className="input" /></div>
        <div><label className="label" htmlFor="held_at">Date & time (IST) *</label><input id="held_at" name="held_at" type="datetime-local" required defaultValue={nowLocal()} className="input" /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="duration">Duration</label><select id="duration" name="duration" defaultValue="60" className="input"><option value="30">30 min</option><option value="45">45 min</option><option value="60">1 hour</option><option value="90">1.5 hours</option><option value="120">2 hours</option></select></div>
          <div><label className="label" htmlFor="location">Place</label><input id="location" name="location" className="input" placeholder="Board room" /></div>
        </div>
        <div><label className="label" htmlFor="chair_id">Chaired by</label><select id="chair_id" name="chair_id" defaultValue={people.find((p) => p.core)?.id ?? me} className="input">{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      </div>
      <fieldset>
        <legend className="label">Attendees ({att.length})</legend>
        {att.map((a) => <input key={a} type="hidden" name="attendees" value={a} />)}
        <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
          {people.map((p) => {
            const on = att.includes(p.id);
            return <button type="button" key={p.id} onClick={() => setAtt(on ? att.filter((x) => x !== p.id) : [...att, p.id])} aria-pressed={on} className={`rounded-full border px-3 py-1 text-xs transition ${on ? "border-brand-400/60 bg-brand-500/20 text-white" : "border-white/10 text-white/55 hover:text-white"}`}>{p.name}</button>;
          })}
        </div>
      </fieldset>
      <div className="grid gap-4 md:grid-cols-2">
        <div><label className="label" htmlFor="agenda">Agenda</label><textarea id="agenda" name="agenda" rows={3} className="input" placeholder="One topic per line" /></div>
        <div><label className="label" htmlFor="decisions">Key decisions</label><textarea id="decisions" name="decisions" rows={3} className="input" placeholder="One decision per line (fill in after the meeting if it's upcoming)" /></div>
        <div><label className="label" htmlFor="minutes">Minutes of meeting</label><textarea id="minutes" name="minutes" rows={3} className="input" /></div>
        <div><label className="label" htmlFor="minutes_link">Minutes document link</label><input id="minutes_link" name="minutes_link" inputMode="url" placeholder="https://docs.google.com/…" className="input" /><p className="mt-1 text-[11px] text-white/35">Minutes prepared by you are recorded automatically.</p></div>
      </div>
      <fieldset className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
        <legend className="px-1 text-xs font-medium text-white/70">Google Calendar</legend>
        {google ? (
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" name="google" defaultChecked className="accent-brand-500" /> Send calendar invites to attendees</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="meet" defaultChecked className="accent-brand-500" /> Add a Google Meet link</label>
          </div>
        ) : (
          <p className="text-xs text-white/50">After saving you&apos;ll get an <b className="text-white/75">Add to Google Calendar</b> button with attendees pre-filled. To send invites and Meet links automatically, IT connects Google Workspace once (see README).</p>
        )}
      </fieldset>
      {state?.error && <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{state.error}</p>}
      <div className="flex justify-end"><button disabled={pending} className="btn-primary px-6 py-3"><Save size={16} /> {pending ? "Saving…" : "Save meeting"}</button></div>
    </form>
  );
}
