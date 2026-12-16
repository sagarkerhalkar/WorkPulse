import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { canCreateMeeting } from "@/lib/permissions";
import { getCurrentUser, listPeople } from "@/lib/people";
import MeetingForm from "./MeetingForm";

export const metadata = { title: "New meeting" };

export default async function NewMeetingPage() {
  const me = (await getCurrentUser())!;
  if (!canCreateMeeting(me)) redirect("/meetings");
  const people = await listPeople();
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Record a meeting" subtitle="After saving, add each decision as an action item: it lands on the owner's dashboard automatically." />
      <MeetingForm me={me.id} people={people.map((p) => ({ id: p.id, name: p.name, sub: p.title, core: p.role === "super_admin" || p.role === "core" }))} />
    </div>
  );
}
