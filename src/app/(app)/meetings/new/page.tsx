import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { canCreateMeeting } from "@/lib/permissions";
import { googleConfigured } from "@/lib/google";
import { getCurrentUser, listPeople } from "@/lib/people";
import MeetingForm from "./MeetingForm";

export const metadata = { title: "New meeting" };

export default async function NewMeetingPage() {
  const me = (await getCurrentUser())!;
  if (!canCreateMeeting(me)) redirect("/meetings");
  const people = await listPeople();
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Schedule or record a meeting" subtitle="Schedule upcoming meetings (with Google Calendar invites) or record one that already happened, then turn decisions into action items." />
      <MeetingForm google={googleConfigured} me={me.id} people={people.map((p) => ({ id: p.id, name: p.name, sub: p.title, core: p.role === "super_admin" || p.role === "core" }))} />
    </div>
  );
}
