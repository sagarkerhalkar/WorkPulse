import { CheckCircle2, Plus } from "lucide-react";
import Link from "next/link";
import TaskTable from "@/components/TaskTable";
import { PageHeader } from "@/components/ui";
import { canAssign, getCurrentUser, listEmployees, listVisibleTasks } from "@/lib/repo";

export const metadata = { title: "Tasks" };

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  const { created } = await searchParams;
  const me = (await getCurrentUser())!;
  const [tasks, people] = await Promise.all([listVisibleTasks(me), listEmployees()]);
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Tasks"
        subtitle={me.role === "employee" ? "Everything assigned to you." : "All work across your team, with live status."}
        action={canAssign(me) && <Link href="/tasks/new" className="btn-primary"><Plus size={16} /> Assign work</Link>}
      />
      {created && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          <CheckCircle2 size={16} /> {created === "1" ? "Task assigned." : `${created} tasks assigned.`} The team has been notified.
        </div>
      )}
      <TaskTable tasks={tasks} people={people.map((p) => ({ id: p.id, name: p.name, department: p.department }))} meId={me.id} />
    </div>
  );
}
