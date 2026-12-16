import { CalendarDays, ChevronRight, Plus, Users } from "lucide-react";
import Link from "next/link";
import { Empty, PageHeader, Progress } from "@/components/ui";
import { fmtFull } from "@/lib/format";
import { canCreateMeeting, isSuper } from "@/lib/permissions";
import { getCurrentUser, listAllPeople } from "@/lib/people";
import { all } from "@/lib/store";
import { isOverdue } from "@/lib/types";

export const metadata = { title: "Meetings" };

export default async function MeetingsPage() {
  const me = (await getCurrentUser())!;
  const [meetings, tasks, people] = await Promise.all([all("meetings"), all("tasks"), listAllPeople()]);
  const mine = meetings.filter((m) => isSuper(me) || m.attendees.includes(me.id) || m.chair_id === me.id || m.minutes_by === me.id).sort((a, b) => b.held_at.localeCompare(a.held_at));
  const name = (id: string) => people.find((p) => p.id === id)?.name ?? "";
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Meetings & minutes" subtitle="Every decision becomes a tracked action item" action={canCreateMeeting(me) && <Link href="/meetings/new" className="btn-primary"><Plus size={16} /> Schedule meeting</Link>} />
      {mine.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {mine.map((m) => {
            const items = tasks.filter((t) => t.meeting_id === m.id && t.status !== "cancelled");
            const done = items.filter((t) => t.status === "approved").length;
            const late = items.filter((t) => isOverdue(t)).length;
            return (
              <Link key={m.id} href={`/meetings/${m.id}`} className="glass group block p-4 transition hover:border-brand-400/40">
                <div className="flex items-start justify-between gap-3"><p className="font-medium group-hover:text-brand-100">{m.title}{+new Date(m.held_at) > Date.now() && <span className="ml-2 rounded-full bg-aqua-500/15 px-2 py-0.5 align-middle text-[10px] font-medium text-aqua-200">Upcoming</span>}{m.meet_link && <span className="ml-1.5 rounded-full bg-sky-500/15 px-2 py-0.5 align-middle text-[10px] text-sky-200">Meet</span>}</p><ChevronRight size={16} className="shrink-0 text-white/30" /></div>
                <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-white/45"><span><CalendarDays size={12} className="mr-1 inline" />{fmtFull(m.held_at)}</span><span><Users size={12} className="mr-1 inline" />{m.attendees.length} attendees · chaired by {name(m.chair_id)}</span></p>
                <div className="mt-3 flex items-center gap-3"><Progress value={items.length ? (done / items.length) * 100 : 0} className="flex-1" /><span className="shrink-0 text-xs text-white/55">{done}/{items.length} action items closed{late ? <span className="text-rose-300"> · {late} overdue</span> : ""}</span></div>
              </Link>
            );
          })}
        </div>
      ) : <Empty>No meetings recorded yet.</Empty>}
    </div>
  );
}
