import { AlertTriangle, ArrowLeft, CalendarPlus, CheckCircle2, ExternalLink, MapPin, Plus, Video } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TaskRow } from "@/components/TaskCard";
import { Avatar, Empty, PageHeader, Progress, Tabs } from "@/components/ui";
import { fmtFull } from "@/lib/format";
import { googleAddLink } from "@/lib/google";
import { canAssign, canCreateMeeting, isSuper } from "@/lib/permissions";
import { getCurrentUser, listAllPeople } from "@/lib/people";
import { meetingBundle } from "@/lib/tasks";
import { isOverdue } from "@/lib/types";
import { toCards } from "@/lib/view";
import MinutesEditor from "./MinutesEditor";

export default async function MeetingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string; added?: string; calerr?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [me, b, people] = await Promise.all([getCurrentUser(), meetingBundle(id), listAllPeople()]);
  if (!me || !b) notFound();
  const { meeting: m, actions, previous, previousPending } = b;
  if (!isSuper(me) && !m.attendees.includes(me.id) && m.chair_id !== me.id && m.minutes_by !== me.id) notFound();
  const name = (pid: string) => people.find((p) => p.id === pid)?.name ?? "";
  const cards = new Map((await toCards([...actions, ...previousPending])).map((c) => [c.id, c]));
  const live = actions.filter((t) => t.status !== "cancelled");
  const done = live.filter((t) => t.status === "approved").length;
  const upcoming = +new Date(m.held_at) > Date.now();
  const emails = people.filter((p) => m.attendees.includes(p.id)).map((p) => p.email);
  const addLink = googleAddLink({ title: m.title, start: m.held_at, end: m.ends_at ?? new Date(+new Date(m.held_at) + 3_600_000).toISOString(), details: m.agenda, location: m.location, guests: emails });
  const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/meetings" className="mb-4 inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white"><ArrowLeft size={15} /> Meetings</Link>
      <PageHeader title={m.title} subtitle={`${fmtFull(m.held_at)} · chaired by ${name(m.chair_id)} · minutes by ${name(m.minutes_by)}`} action={canAssign(me) && <Link href={`/tasks/new?meeting=${m.id}`} className="btn-primary"><Plus size={16} /> Add action item</Link>} />
      {(sp.created || sp.added) && <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200"><CheckCircle2 size={16} /> {sp.added ? `Action item ${sp.added} assigned and the owner notified.` : "Meeting saved. Now add each decision as an action item."}</div>}
      {sp.calerr && <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-200"><AlertTriangle size={16} className="mt-0.5 shrink-0" /> Saved, but Google Calendar didn&apos;t accept the invite ({sp.calerr}). Use “Add to Google Calendar” below, or ask IT to check the Google setup.</div>}
      <div className="glass mb-4 flex flex-wrap items-center gap-2 p-3">
        {upcoming && <span className="rounded-full bg-aqua-500/15 px-2.5 py-1 text-xs font-medium text-aqua-200">Upcoming</span>}
        {m.location && <span className="flex items-center gap-1 text-xs text-white/55"><MapPin size={13} />{m.location}</span>}
        <span className="ml-auto flex flex-wrap gap-2">
          {m.meet_link && <a href={m.meet_link} target="_blank" rel="noreferrer" className="btn-primary py-2"><Video size={15} /> Join Google Meet</a>}
          {m.google_link ? <a href={m.google_link} target="_blank" rel="noreferrer" className="btn-ghost py-2"><CalendarPlus size={15} /> Open in Google Calendar</a> : <a href={addLink} target="_blank" rel="noreferrer" className="btn-ghost py-2"><CalendarPlus size={15} /> Add to Google Calendar</a>}
        </span>
        {m.google_event_id && <p className="w-full text-[11px] text-emerald-300/80">Invites sent to {emails.length} attendees from Google Calendar.</p>}
      </div>
      <div className="glass mb-4 flex flex-wrap items-center gap-4 p-4">
        <div className="min-w-0 flex-1 basis-60"><p className="text-xs text-white/45">Action items closed</p><div className="mt-1.5 flex items-center gap-3"><Progress value={live.length ? (done / live.length) * 100 : 0} className="flex-1" /><span className="text-sm tabular-nums">{done}/{live.length}</span></div></div>
        <div className="flex -space-x-2">{m.attendees.slice(0, 8).map((a) => <span key={a} title={name(a)}><Avatar name={name(a)} size={30} /></span>)}</div>
      </div>
      <section className="glass min-w-0 p-4 md:p-5">
        <Tabs
          tabs={[
            {
              key: "actions", label: "Action items", count: live.length,
              content: actions.length ? (
                <div className="divide-y divide-white/5">
                  {[...actions].sort((a, x) => Number(x.status !== "approved") - Number(a.status !== "approved") || a.deadline.localeCompare(x.deadline)).slice(0, 8).map((t) => <TaskRow key={t.id} t={cards.get(t.id)!} />)}
                  {actions.length > 8 && <Link href={`/tasks?meeting=${m.id}&view=all`} className="block pt-2.5 text-xs text-brand-200">See all {actions.length} action items in the task register →</Link>}
                </div>
              ) : <Empty>No action items yet. Use “Add action item” for each decision.</Empty>,
            },
            {
              key: "minutes", label: "Minutes",
              content: (
                <div className="grid gap-5 md:grid-cols-2">
                  <div><h3 className="mb-1.5 text-sm font-semibold">Agenda</h3>{lines(m.agenda).length ? <ul className="list-disc space-y-1 pl-5 text-sm text-white/75">{lines(m.agenda).map((l, i) => <li key={i}>{l}</li>)}</ul> : <p className="text-sm text-white/40">—</p>}</div>
                  <div><h3 className="mb-1.5 text-sm font-semibold">Key decisions</h3>{lines(m.decisions).length ? <ul className="list-disc space-y-1 pl-5 text-sm text-white/75">{lines(m.decisions).map((l, i) => <li key={i}>{l}</li>)}</ul> : <p className="text-sm text-white/40">—</p>}</div>
                  <div className="md:col-span-2"><h3 className="mb-1.5 text-sm font-semibold">Minutes</h3><p className="whitespace-pre-wrap text-sm text-white/75">{m.minutes || "—"}</p>{m.minutes_link && <a href={m.minutes_link} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm text-brand-200">Open minutes document <ExternalLink size={13} /></a>}</div>
                  <div className="md:col-span-2"><h3 className="mb-1.5 text-sm font-semibold">Attendees</h3><p className="text-sm text-white/70">{m.attendees.map(name).join(", ")}</p></div>
                  {canCreateMeeting(me) && <div className="md:col-span-2"><MinutesEditor id={m.id} decisions={m.decisions} minutes={m.minutes} link={m.minutes_link ?? ""} /></div>}
                </div>
              ),
            },
            {
              key: "previous", label: "Previous meeting review", count: previousPending.length,
              content: previous ? (
                <div>
                  <p className="mb-2 text-sm text-white/55">Still open from <Link href={`/meetings/${previous.id}`} className="text-brand-200">{previous.title} · {fmtFull(previous.held_at)}</Link>: who is responsible for each pending decision.</p>
                  {previousPending.length ? <div className="divide-y divide-white/5">{previousPending.map((t) => <TaskRow key={t.id} t={cards.get(t.id)!} right={isOverdue(t) ? undefined : <span className="text-xs text-white/45">pending</span>} />)}</div> : <Empty>Everything from the previous meeting is closed.</Empty>}
                </div>
              ) : <Empty>This is the first recorded meeting.</Empty>,
            },
          ]}
        />
      </section>
    </div>
  );
}
