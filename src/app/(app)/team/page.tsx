import { CheckCircle2, UserPlus } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader, Tabs } from "@/components/ui";
import { listDepartments } from "@/lib/departments";
import { canManagePeople, isSuper } from "@/lib/permissions";
import { getCurrentUser, listAllPeople, reportsOf } from "@/lib/people";
import { summarize } from "@/lib/stats";
import { visibleTasks } from "@/lib/tasks";
import { ROLE_LABEL } from "@/lib/types";
import Departments from "./Departments";
import TeamList from "./TeamList";

export const metadata = { title: "Team" };

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ added?: string; deleted?: string; renamed?: string }> }) {
  const sp = await searchParams;
  const me = (await getCurrentUser())!;
  const manage = canManagePeople(me);
  if (me.role === "member" && !manage) redirect("/dashboard");
  const [everyone, tasks, depts] = await Promise.all([listAllPeople(), visibleTasks(me), listDepartments()]);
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
      {(sp.added || sp.deleted) && <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200"><CheckCircle2 size={16} /> <span>{sp.added ? "Person added. Share their username (or email) and password with them privately." : "Person deleted."}{sp.renamed && <span className="block text-xs text-emerald-200/80">A disabled account with the same details was renamed to keep both apart: {sp.renamed}. Its history is unchanged.</span>}</span></div>}
      <Tabs
        tabs={[
          { key: "people", label: "People", count: rows.filter((r) => r.active).length, content: <TeamList rows={rows} canEdit={manage} /> },
          {
            key: "departments", label: "Departments", count: depts.length,
            content: (
              <Departments
                canEdit={manage}
                people={everyone.filter((p) => p.active).map((p) => ({ id: p.id, name: p.name }))}
                depts={depts.map((d) => {
                  const s = summarize(recent.filter((t) => t.department === d.name));
                  return { id: d.id, name: d.name, head_id: d.head_id, head: everyone.find((p) => p.id === d.head_id)?.name ?? null, people: everyone.filter((p) => p.active && p.department === d.name).length, open: s.open, overdue: s.overdue, completion: s.completionRate, onTime: s.onTimeRate };
                })}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
