import { CheckCircle2, Plus } from "lucide-react";
import Link from "next/link";
import TaskRegister from "@/components/TaskRegister";
import { PageHeader } from "@/components/ui";
import { canAssign, isSuper } from "@/lib/permissions";
import { getCurrentUser, listAllPeople } from "@/lib/people";
import { all } from "@/lib/store";
import { visibleTasks } from "@/lib/tasks";
import { toCards } from "@/lib/view";

export const metadata = { title: "Tasks" };

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ created?: string; view?: string; meeting?: string; person?: string }> }) {
  const sp = await searchParams;
  const me = (await getCurrentUser())!;
  const tasks = await visibleTasks(me);
  const [cards, people, meetings] = await Promise.all([toCards(tasks), listAllPeople(), all("meetings")]);
  const involved = new Set(tasks.map((t) => t.assignee_id));
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Task register"
        subtitle={isSuper(me) ? "Every task in the organisation" : "Your tasks and your team's"}
        action={canAssign(me) && <Link href="/tasks/new" className="btn-primary"><Plus size={16} /> Assign task</Link>}
      />
      {sp.created && <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200"><CheckCircle2 size={16} /> Task {sp.created} assigned. The assignee has been notified.</div>}
      <TaskRegister
        tasks={cards}
        people={people.filter((p) => involved.has(p.id)).map((p) => ({ id: p.id, name: p.name }))}
        meetings={meetings.sort((a, b) => b.held_at.localeCompare(a.held_at)).map((m) => ({ id: m.id, title: `${m.title} · ${new Date(m.held_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` }))}
        initial={{ view: sp.view, meeting: sp.meeting, person: sp.person }}
      />
    </div>
  );
}
