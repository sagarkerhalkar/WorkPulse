import { CheckCircle2, UserPlus } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { canManagePeople, isSuper } from "@/lib/permissions";
import { getCurrentUser, listAllPeople, reportsOf } from "@/lib/people";
import { summarize } from "@/lib/stats";
import { visibleTasks } from "@/lib/tasks";
import { ROLE_LABEL } from "@/lib/types";
import TeamList from "./TeamList";

export const metadata = { title: "Team" };

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ added?: string; deleted?: string }> }) {
  const sp = await searchParams;
  const me = (await getCurrentUser())!;
  const manage = canManagePeople(me);
  if (me.role === "member" && !manage) redirect("/dashboard");
  const [everyone, tasks] = await Promise.all([listAllPeople(), visibleTasks(me)]);
  const team = isSuper(me) || manage ? everyone : everyone.filter((p) => reportsOf(me, everyone).has(p.id));
  const recent = tasks.filter((t) => t.status !== "approved" || +new Date(t.created_at) > Date.now() - 90 * 86_400_000);
  const rows = team.map((p) => {
    const s = summarize(recent.filter((t) => t.assignee_id === p.id));
    return {
      id: p.id, name: p.name, title: p.title, department: p.department, role: ROLE_LABEL[p.role] + (p.tech_admin ? " · Tech" : ""), active: p.active,
      username: p.username, manager: everyone.find((x) => x.id === p.manager_id)?.name ?? null,
      open: s.open, overdue: s.overdue, onTime: s.onTimeRate, completion: s.completionRate, wa: Boolean(p.whatsapp), tg: Boolean(p.telegram_chat_id),
    };
  });
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Team" subtitle={`${rows.filter((r) => r.active).length} active people · last 90 days`} action={manage && <Link href="/team/new" className="btn-primary"><UserPlus size={16} /> Add person</Link>} />
      {(sp.added || sp.deleted) && <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200"><CheckCircle2 size={16} /> {sp.added ? "Person added. Share their username (or email) and password with them privately." : "Person deleted."}</div>}
      <TeamList rows={rows} canEdit={manage} />
    </div>
  );
}
