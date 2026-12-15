import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { canAssign, getCurrentUser, listEmployees, reportsOf } from "@/lib/repo";
import NewTaskForm from "./NewTaskForm";

export const metadata = { title: "Assign work" };

export default async function NewTaskPage() {
  const me = (await getCurrentUser())!;
  if (!canAssign(me)) redirect("/tasks");
  const people = await listEmployees();
  const team = me.role === "admin" ? people.filter((p) => p.id !== me.id) : people.filter((p) => reportsOf(me, people).has(p.id));
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Assign work" subtitle="The person is notified instantly by email, WhatsApp and Telegram." />
      <NewTaskForm people={team.map((p) => ({ id: p.id, name: p.name, title: p.title, department: p.department }))} />
    </div>
  );
}
