import { ArrowLeft, CalendarPlus, ExternalLink, FileText, GitBranch, Link2, NotebookPen, Paperclip, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, Empty, PriorityTag, Progress, StatusBadge, Tabs } from "@/components/ui";
import { fmtDate, fmtDateTime, fmtFull, relDeadline } from "@/lib/format";
import { googleAddLink } from "@/lib/google";
import { canApprove, canCancel, canChangeDeadline, isSuper } from "@/lib/permissions";
import { getCurrentUser, listAllPeople } from "@/lib/people";
import { assignablePeople, canView, taskBundle } from "@/lib/tasks";
import { STATUS_LABEL, isOverdue, progressOf, type Activity } from "@/lib/types";
import Milestones from "./Milestones";
import TaskActions from "./TaskActions";

const ACTION_LABEL: Record<string, string> = {
  assigned: "assigned the task", acknowledged: "acknowledged", started: "started work", unblocked: "resumed after a blocker", subtask_done: "completed a milestone",
  subtask_reopened: "reopened a milestone", subtask_added: "added a milestone", update: "posted an update", document_added: "added a document", blocked: "reported a blocker",
  on_hold: "put the task on hold", resumed: "resumed the task", submitted: "submitted for review", approved: "approved and closed", changes_requested: "requested changes",
  reopened: "reopened the task", proof_added: "attached work proof", edited: "edited the task", reassigned: "reassigned the task", cancelled: "cancelled the task", deadline_changed: "changed the deadline", extension_requested: "requested an extension", extension_rejected: "rejected the extension",
};

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [me, b, people] = await Promise.all([getCurrentUser(), taskBundle(id), listAllPeople()]);
  if (!me || !b || !(await canView(me, b.task))) notFound();
  const { task: t, subtasks, activity, extensions, meeting, dependencies } = b;
  const P = (pid: string) => people.find((p) => p.id === pid);
  const owner = P(t.assignee_id);
  const overdue = isOverdue(t);
  const pct = progressOf(subtasks);
  const extended = t.deadline !== t.original_deadline;
  const pending = extensions.find((x) => x.status === "pending") ?? null;
  const isOwner = me.id === t.assignee_id;
  const isCollab = t.collaborators.includes(me.id);
  const canEdit = isSuper(me) || t.assigned_by === me.id;
  const assignees = canEdit ? (await assignablePeople(me)).map((p) => ({ id: p.id, name: p.name })) : [];
  const reviewers = canEdit ? people.filter((p) => p.active && p.role !== "member").map((p) => ({ id: p.id, name: p.name })) : [];

  const ActivityRow = ({ a }: { a: Activity }) => (
    <li className="flex gap-3 py-2.5">
      <Avatar name={P(a.actor_id)?.name ?? "?"} size={26} />
      <div className="min-w-0 text-sm">
        <p><b className="font-medium">{P(a.actor_id)?.name}</b> <span className="text-white/55">{ACTION_LABEL[a.action] ?? a.action}</span></p>
        {a.detail && <p className="mt-0.5 break-words text-white/70">{a.detail}</p>}
        <p className="mt-0.5 text-[11px] text-white/35">{fmtFull(a.at)}</p>
      </div>
    </li>
  );

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/tasks" className="mb-4 inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white"><ArrowLeft size={15} /> Task register</Link>

      <section className="glass relative overflow-hidden p-4 md:p-6">
        <div aria-hidden className={`absolute -right-24 -top-24 h-64 w-64 rounded-full blur-[90px] ${overdue ? "bg-rose-500/25" : t.status === "approved" ? "bg-emerald-500/20" : "bg-brand-500/25"}`} />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2 text-xs"><span className="font-mono text-white/50">{t.code}</span><PriorityTag priority={t.priority} /><StatusBadge status={t.status} overdue={overdue} />{overdue && <span className="text-white/45">{STATUS_LABEL[t.status]}</span>}<span className={`rounded-md px-2 py-0.5 text-[11px] ring-1 ${t.proof_required ? "bg-white/5 text-white/70 ring-white/15" : "bg-white/[0.03] text-white/45 ring-white/10"}`}>{t.proof_required ? "Proof required" : "Proof optional"}</span></div>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight md:text-3xl">{t.title}</h1>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm lg:grid-cols-4">
            <div><dt className="text-[11px] uppercase tracking-wider text-white/40">Assigned to</dt><dd className="mt-0.5 flex items-center gap-1.5 font-medium"><Avatar name={owner?.name ?? "?"} size={20} />{owner?.name}</dd></div>
            <div><dt className="text-[11px] uppercase tracking-wider text-white/40">Assigned by</dt><dd className="mt-0.5 font-medium">{P(t.assigned_by)?.name}</dd><dd className="text-[11px] text-white/40">{fmtDate(t.created_at)}</dd></div>
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-white/40">Final deadline</dt>
              <dd className={`mt-0.5 font-medium ${overdue ? "text-rose-300" : ""}`}>{fmtDateTime(t.deadline)}</dd>
              <dd className="text-[11px] text-white/40">{t.status === "approved" ? `Closed ${fmtDate(t.approved_at!)}` : relDeadline(t.deadline)}{extended && <> · original {fmtDate(t.original_deadline)} ({t.extension_count} ext.)</>}</dd>
            </div>
            <div><dt className="text-[11px] uppercase tracking-wider text-white/40">Reviewer</dt><dd className="mt-0.5 font-medium">{P(t.reviewer_id)?.name}</dd>{t.first_submitted_at && <dd className="text-[11px] text-white/40">Submitted {fmtDateTime(t.first_submitted_at)}</dd>}</div>
          </dl>
          <div className="mt-4 flex items-center gap-3"><Progress value={pct} tone={overdue ? "bad" : t.status === "approved" ? "good" : "brand"} className="flex-1" /><span className="shrink-0 text-xs tabular-nums text-white/55">{subtasks.filter((s) => s.done).length}/{subtasks.length} · {pct}%</span></div>
          {t.status !== "approved" && t.status !== "cancelled" && (
            <a href={googleAddLink({ title: `Deadline: ${t.title} (${t.code})`, start: new Date(+new Date(t.deadline) - 30 * 60_000).toISOString(), end: t.deadline, details: t.description })} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs text-sky-200 hover:text-white">
              <CalendarPlus size={14} /> {t.calendar_event_id ? "In Google Calendar · add again" : "Add deadline to Google Calendar"}
            </a>
          )}
          {t.delay_reason && <p className="mt-3 rounded-lg border border-rose-400/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">Delay explanation: {t.delay_reason}</p>}
        </div>
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="lg:order-2">
          <TaskActions
            id={t.id}
            status={t.status}
            deadline={t.deadline}
            hasDeliverable={t.deliverables.length > 0}
            proofRequired={t.proof_required}
            edit={canEdit && !["approved", "cancelled"].includes(t.status) ? { title: t.title, description: t.description, priority: t.priority, assignee_id: t.assignee_id, reviewer_id: t.reviewer_id, collaborators: t.collaborators, proof_required: t.proof_required, assignees, reviewers } : null}
            late={overdue || Date.now() > +new Date(t.deadline)}
            pending={pending ? { id: pending.id, to: fmtDateTime(pending.requested_deadline), reason: pending.reason, by: P(pending.requested_by)?.name ?? "" } : null}
            can={{ owner: isOwner, collab: isCollab, approve: canApprove(t, me), deadline: canChangeDeadline(t, me), cancel: canCancel(t, me), hold: isSuper(me) || t.assigned_by === me.id, decide: isSuper(me) }}
          />
        </div>
        <section className="glass min-w-0 p-4 md:p-5 lg:order-1">
          <Tabs
            tabs={[
              {
                key: "overview", label: "Overview",
                content: (
                  <div className="space-y-5">
                    {t.description && <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/75">{t.description}</p>}
                    <div>
                      <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><GitBranch size={15} /> Milestones</h3>
                      <Milestones taskId={t.id} items={subtasks.map((s) => ({ id: s.id, title: s.title, deadline: s.deadline ? fmtDay(s.deadline) : null, late: Boolean(s.deadline && !s.done && +new Date(s.deadline) < Date.now()), done: s.done, completed: s.completed_at ? fmtDateTime(s.completed_at) : null }))} canTick={(isOwner || isCollab) && !["approved", "cancelled", "submitted"].includes(t.status)} canAdd={isOwner || t.assigned_by === me.id || isSuper(me)} />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><FileText size={15} /> Supporting documents</h3>
                        {t.documents.length ? <ul className="space-y-1.5">{t.documents.map((d, i) => <li key={i}><a href={d.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg bg-white/[0.04] px-3 py-2 text-sm hover:bg-white/[0.08]"><Link2 size={14} className="shrink-0 text-brand-200" /><span className="truncate">{d.label}</span><ExternalLink size={12} className="ml-auto shrink-0 text-white/30" /></a></li>)}</ul> : <p className="text-sm text-white/40">None</p>}
                      </div>
                      <div className="space-y-3 text-sm">
                        {meeting && <p className="flex items-center gap-2"><NotebookPen size={15} className="text-white/45" /><Link href={`/meetings/${meeting.id}`} className="text-brand-200 hover:text-white">{meeting.title} · {fmtDate(meeting.held_at)}</Link></p>}
                        {t.collaborators.length > 0 && <p className="flex items-start gap-2"><Users size={15} className="mt-0.5 shrink-0 text-white/45" /><span>{t.collaborators.map((c) => P(c)?.name).join(", ")}</span></p>}
                        {dependencies.length > 0 && (
                          <div><p className="mb-1 text-xs text-white/45">Depends on</p>{dependencies.map((d) => <Link key={d.id} href={`/tasks/${d.id}`} className="flex items-center justify-between gap-2 py-1 hover:text-brand-200"><span className="truncate">{d.code} · {d.title}</span><StatusBadge status={d.status} overdue={isOverdue(d)} /></Link>)}</div>
                        )}
                        {t.start_date && <p className="text-xs text-white/45">Start date: {fmtDate(t.start_date)}</p>}
                      </div>
                    </div>
                  </div>
                ),
              },
              {
                key: "deliverables", label: "Deliverables", count: t.deliverables.length,
                content: t.deliverables.length ? (
                  <ul className="grid gap-2 sm:grid-cols-2">{t.deliverables.map((d, i) => {
                    const file = d.url.startsWith("/api/files/");
                    const img = file && /\.(png|jpe?g|gif|webp|avif)$/i.test(d.url);
                    const vid = file && /\.(mp4|webm|mov)$/i.test(d.url);
                    return (
                      <li key={i} className="overflow-hidden rounded-xl border border-white/5 bg-white/[0.03]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {img && <a href={d.url} target="_blank" rel="noreferrer"><img src={d.url} alt={d.label} loading="lazy" className="h-36 w-full object-cover" /></a>}
                        {vid && <video src={d.url} controls preload="metadata" className="h-36 w-full bg-black object-contain" />}
                        <a href={d.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-3 hover:bg-white/[0.04]">
                          {file ? <Paperclip size={16} className="shrink-0 text-aqua-300" /> : <Link2 size={16} className="shrink-0 text-brand-200" />}
                          <span className="min-w-0"><span className="block truncate text-sm font-medium">{d.label}</span><span className="text-xs text-white/40">{file ? "Uploaded file" : "Link"} · {P(d.by)?.name} · {fmtDateTime(d.at)}</span></span>
                          <ExternalLink size={13} className="ml-auto shrink-0 text-white/30" />
                        </a>
                      </li>
                    );
                  })}</ul>
                ) : <Empty>No work proof yet. The owner attaches a link or uploads a file (photo, video, PDF) when submitting.</Empty>,
              },
              { key: "activity", label: "Activity", count: activity.length, content: <ul className="divide-y divide-white/5">{activity.slice(0, 40).map((a) => <ActivityRow key={a.id} a={a} />)}</ul> },
              {
                key: "ext", label: "Extensions", count: extensions.length,
                content: extensions.length ? (
                  <ul className="space-y-2">{extensions.map((x) => <li key={x.id} className="rounded-xl border border-white/5 bg-white/[0.03] p-3 text-sm"><p><b className="font-medium">{P(x.requested_by)?.name}</b> asked to move <span className="text-white/60">{fmtDateTime(x.current_deadline)}</span> → <b>{fmtDateTime(x.requested_deadline)}</b></p><p className="mt-1 text-white/65">{x.reason}</p><p className={`mt-1 text-xs capitalize ${x.status === "approved" ? "text-emerald-300" : x.status === "rejected" ? "text-rose-300" : "text-amber-200"}`}>{x.status}{x.decided_by ? ` by ${P(x.decided_by)?.name}` : ""}</p></li>)}</ul>
                ) : <Empty>No extension requests. Assignees can't change deadlines; they request an extension with a reason.</Empty>,
              },
            ]}
          />
        </section>
      </div>
    </div>
  );
}

function fmtDay(d: string) {
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" }).format(new Date(d));
}
