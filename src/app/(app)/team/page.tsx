import { CheckCircle2, MapPin, Pencil, UserPlus } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Avatar, PageHeader, StaggerItem, Stagger, TiltCard } from "@/components/ui";
import { getCurrentUser, listAllPeople, listEmployees, listVisibleTasks, reportsOf } from "@/lib/repo";
import { inPeriod, summarize } from "@/lib/stats";

export const metadata = { title: "Team" };

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ added?: string; deleted?: string }> }) {
  const sp = await searchParams;
  const me = (await getCurrentUser())!;
  if (me.role === "employee") redirect("/dashboard");
  const [people, tasks] = await Promise.all([listEmployees(), listVisibleTasks(me)]);
  const team = me.role === "admin" ? people : people.filter((p) => reportsOf(me, people).has(p.id));
  const depts = [...new Set(team.map((p) => p.department))];
  const admin = me.role === "admin";
  const inactive = admin ? (await listAllPeople()).filter((p) => !p.active) : [];

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Team"
        subtitle={`${team.length} people across ${depts.length} departments · performance for the last 90 days`}
        action={admin && <Link href="/team/new" className="btn-primary"><UserPlus size={16} /> Add person</Link>}
      />
      {(sp.added || sp.deleted) && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          <CheckCircle2 size={16} /> {sp.added ? "Person added. Share their username (or email) and password with them." : "Person deleted."}
        </div>
      )}
      {depts.map((d) => (
        <section key={d} className="mb-10">
          <h2 className="mb-4 text-sm font-medium uppercase tracking-[0.18em] text-white/45">{d}</h2>
          <Stagger className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {team.filter((p) => p.department === d).map((p) => {
              const s = summarize(tasks.filter((t) => t.assigned_to === p.id && (inPeriod(t, 90) || t.status !== "completed")));
              const mgr = people.find((x) => x.id === p.manager_id);
              return (
                <StaggerItem key={p.id}>
                  <TiltCard intensity={7} className="p-5">
                    <div className="flex items-center gap-3">
                      <Avatar name={p.name} size={46} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{p.name}</p>
                        <p className="truncate text-xs text-white/50">{p.title}</p>
                      </div>
                      <span className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] capitalize text-white/55">{p.role}</span>
                      {admin && <Link href={`/team/${p.id}`} aria-label={`Edit ${p.name}`} className="grid h-8 w-8 place-items-center rounded-lg text-white/45 hover:bg-white/10 hover:text-white"><Pencil size={14} /></Link>}
                    </div>
                    {p.username && <p className="mt-3 text-xs text-white/40">Login: <span className="font-mono text-white/65">{p.username}</span></p>}
                    <div className="mt-2 flex items-center gap-3 text-xs text-white/45">
                      <span className="flex items-center gap-1"><MapPin size={12} />{p.city}</span>
                      {mgr && <span>Reports to {mgr.name}</span>}
                    </div>
                    <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                      {[["Done", `${s.completionRate}%`], ["On time", `${s.onTimeRate}%`], ["Pending", s.pending], ["Overdue", s.overdue]].map(([k, v]) => (
                        <div key={String(k)} className="rounded-lg bg-white/[0.04] py-2">
                          <p className={`font-display text-lg font-semibold ${k === "Overdue" && Number(v) > 0 ? "text-rose-300" : ""}`}>{v}</p>
                          <p className="text-[10px] uppercase tracking-wider text-white/40">{k}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 flex gap-1.5 text-[11px]">
                      <span className={`rounded-full px-2 py-0.5 ${p.email ? "bg-brand-500/15 text-brand-200" : "bg-white/5 text-white/30"}`}>Email</span>
                      <span className={`rounded-full px-2 py-0.5 ${p.whatsapp ? "bg-emerald-500/15 text-emerald-300" : "bg-white/5 text-white/30"}`}>WhatsApp</span>
                      <span className={`rounded-full px-2 py-0.5 ${p.telegram_chat_id ? "bg-sky-500/15 text-sky-300" : "bg-white/5 text-white/30"}`}>Telegram</span>
                    </div>
                  </TiltCard>
                </StaggerItem>
              );
            })}
          </Stagger>
        </section>
      ))}
      {inactive.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 text-sm font-medium uppercase tracking-[0.18em] text-white/35">Inactive (no access)</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {inactive.map((p) => (
              <Link key={p.id} href={`/team/${p.id}`} className="glass flex items-center gap-3 p-4 opacity-60 transition hover:opacity-100">
                <Avatar name={p.name} size={36} />
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{p.name}</span><span className="block truncate text-xs text-white/45">{p.title}</span></span>
                <Pencil size={14} className="text-white/40" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
