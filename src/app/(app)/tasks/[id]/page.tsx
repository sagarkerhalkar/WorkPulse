import { format, formatDistanceStrict } from "date-fns";
import { ArrowLeft, CalendarClock, Film, Image as ImageIcon, Link2, Star } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, PriorityTag, StatusBadge } from "@/components/ui";
import { getCurrentUser, getTaskDetail, listEmployees } from "@/lib/repo";
import { STATUS_LABEL, isOverdue } from "@/lib/types";
import TaskActions from "./TaskActions";

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [me, detail, people] = await Promise.all([getCurrentUser(), getTaskDetail(id), listEmployees()]);
  if (!detail || !me) notFound();
  const { task, updates, proofs } = detail;
  const p = (pid: string) => people.find((x) => x.id === pid);
  const owner = p(task.assigned_to);
  const boss = p(task.assigned_by);
  const overdue = isOverdue(task);
  const isOwner = me.id === task.assigned_to;
  const isAssigner = me.id === task.assigned_by || me.role === "admin";
  if (!isOwner && !isAssigner && me.role === "employee") notFound();

  const workingTime = task.started_at ? formatDistanceStrict(new Date(task.completed_at ?? Date.now()), new Date(task.started_at)) : "Not started";
  const ProofIcon = { link: Link2, photo: ImageIcon, video: Film };

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/tasks" className="mb-6 inline-flex items-center gap-2 text-sm text-white/50 hover:text-white"><ArrowLeft size={15} /> All tasks</Link>

      <div className="glass relative overflow-hidden p-6 md:p-8">
        <div aria-hidden className={`absolute -right-24 -top-24 h-72 w-72 rounded-full blur-[90px] ${overdue ? "bg-rose-500/25" : task.status === "completed" ? "bg-emerald-500/20" : "bg-brand-500/25"}`} />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-3"><StatusBadge status={task.status} overdue={overdue} /><PriorityTag priority={task.priority} /><span className="text-xs text-white/40">{task.department}</span></div>
            <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight md:text-4xl">{task.title}</h1>
            {task.description && <p className="mt-3 whitespace-pre-wrap leading-relaxed text-white/60">{task.description}</p>}
          </div>
        </div>
        <div className="relative mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Owner", owner?.name ?? "—", owner?.title],
            ["Assigned by", boss?.name ?? "—", format(new Date(task.created_at), "d MMM yyyy")],
            ["Deadline", format(new Date(task.deadline), "d MMM, h:mm a"), overdue ? `Late by ${formatDistanceStrict(new Date(), new Date(task.deadline))}` : task.completed_at ? (task.completed_at <= task.deadline ? "Delivered on time" : "Delivered late") : `in ${formatDistanceStrict(new Date(task.deadline), new Date())}`],
            ["Working time", workingTime, task.completed_at ? `Done ${format(new Date(task.completed_at), "d MMM, h:mm a")}` : STATUS_LABEL[task.status]],
          ].map(([k, v, sub]) => (
            <div key={k} className="rounded-xl border border-white/5 bg-white/[0.03] p-4">
              <p className="text-xs uppercase tracking-wider text-white/40">{k}</p>
              <p className="mt-1.5 font-medium">{v}</p>
              {sub && <p className={`mt-0.5 text-xs ${String(sub).startsWith("Late") || sub === "Delivered late" ? "text-rose-300" : "text-white/45"}`}>{sub}</p>}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="glass p-6">
            <h2 className="mb-4 font-semibold">Proof of work</h2>
            {proofs.length ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {proofs.map((pr) => {
                  const Icon = ProofIcon[pr.kind];
                  return (
                    <li key={pr.id}>
                      <a href={pr.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-3 transition hover:border-brand-400/40 hover:bg-white/[0.06]">
                        <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-500/15"><Icon size={18} className="text-brand-200" /></span>
                        <span className="min-w-0"><span className="block truncate text-sm font-medium">{pr.label || pr.url}</span><span className="block text-xs capitalize text-white/45">{pr.kind} · {format(new Date(pr.at), "d MMM, h:mm a")}</span></span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-white/45">No proof yet. The owner adds a link, photo or video before marking the task complete.</p>
            )}
          </section>

          {task.rating && (
            <section className="glass p-6">
              <h2 className="mb-3 font-semibold">Quality review</h2>
              <div className="flex items-center gap-1">{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={20} className={n <= task.rating! ? "fill-amber-300 text-amber-300" : "text-white/20"} />)}<span className="ml-2 text-sm text-white/60">{task.rating}/5</span></div>
              {task.review_comment && <p className="mt-3 text-white/70">“{task.review_comment}”</p>}
            </section>
          )}

          <section className="glass p-6">
            <h2 className="mb-5 flex items-center gap-2 font-semibold"><CalendarClock size={18} /> Timeline</h2>
            <ol className="relative ml-3 border-l border-white/10">
              {updates.map((u) => (
                <li key={u.id} className="mb-6 ml-6 last:mb-0">
                  <span className="absolute -left-[7px] mt-1.5 h-3.5 w-3.5 rounded-full border-2 border-ink-900 bg-gradient-to-br from-brand-400 to-aqua-400" />
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Avatar name={p(u.by)?.name ?? "?"} size={22} />
                    <span className="font-medium">{p(u.by)?.name}</span>
                    <span className="text-white/45">{u.from_status ? <>moved from <b className="font-medium text-white/70">{STATUS_LABEL[u.from_status]}</b> to</> : "created as"}</span>
                    <StatusBadge status={u.to_status} />
                  </div>
                  <p className="mt-1 text-xs text-white/40">{format(new Date(u.at), "EEE, d MMM yyyy · h:mm a")}{u.note ? ` · ${u.note}` : ""}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <TaskActions taskId={task.id} status={task.status} isOwner={isOwner} isAssigner={isAssigner} hasProof={proofs.length > 0} reviewed={task.rating != null} />
      </div>
    </div>
  );
}
