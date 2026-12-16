import { redirect } from "next/navigation";
import { googleConfigured } from "@/lib/google";
import { PageHeader } from "@/components/ui";
import { canAssign, isSuper } from "@/lib/permissions";
import { getCurrentUser, listPeople } from "@/lib/people";
import { all } from "@/lib/store";
import { assignablePeople, visibleTasks } from "@/lib/tasks";
import { isOpen, ROLE_LABEL } from "@/lib/types";
import NewTaskForm from "./NewTaskForm";

export const metadata = { title: "Assign task" };

export default async function NewTaskPage({ searchParams }: { searchParams: Promise<{ meeting?: string; to?: string }> }) {
  const sp = await searchParams;
  const me = (await getCurrentUser())!;
  if (!canAssign(me)) redirect("/tasks");
  const [assignable, everyone, meetings, tasks] = await Promise.all([assignablePeople(me), listPeople(), all("meetings"), visibleTasks(me)]);
  const reviewers = everyone.filter((p) => p.role !== "member");
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Assign task" subtitle="One accountable owner, a deadline, and clear milestones. The assignee is notified on WhatsApp, email and their dashboard." />
      <NewTaskForm
        google={googleConfigured}
        me={me.id}
        assignees={assignable.filter((p) => p.id !== me.id || !isSuper(me)).map((p) => ({ id: p.id, name: p.name, sub: `${p.title} · ${ROLE_LABEL[p.role]}` }))}
        everyone={everyone.map((p) => ({ id: p.id, name: p.name, sub: p.department }))}
        reviewers={reviewers.map((p) => ({ id: p.id, name: p.name, sub: ROLE_LABEL[p.role] }))}
        meetings={meetings.sort((a, b) => b.held_at.localeCompare(a.held_at)).map((m) => ({ id: m.id, name: `${m.title} · ${new Date(m.held_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}` }))}
        openTasks={tasks.filter(isOpen).slice(0, 200).map((t) => ({ id: t.id, name: `${t.code} · ${t.title}` }))}
        meetingId={sp.meeting ?? ""}
        assigneeId={sp.to ?? ""}
      />
    </div>
  );
}
