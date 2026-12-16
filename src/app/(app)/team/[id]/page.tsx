import { notFound, redirect } from "next/navigation";
import DeletePerson from "@/components/DeletePerson";
import PersonForm from "@/components/PersonForm";
import { departmentNames } from "@/lib/departments";
import { PageHeader } from "@/components/ui";
import { isSupabaseConfigured } from "@/lib/config";
import { getCurrentUser, listAllPeople } from "@/lib/people";
import { canManagePeople, isSuper } from "@/lib/permissions";
import { editPersonAction } from "../actions";

export const metadata = { title: "Edit person" };

export default async function EditPersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = (await getCurrentUser())!;
  if (!canManagePeople(me)) redirect("/team");
  const people = await listAllPeople();
  const person = people.find((p) => p.id === id);
  if (!person) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={person.name} subtitle="Edit profile, reset password, change access, or deactivate." />
      <PersonForm
        action={editPersonAction}
        person={person}
        managers={people.filter((p) => p.role !== "member" && p.active !== false).map((p) => ({ id: p.id, name: p.name, title: p.title }))}
        departments={await departmentNames()}
        demo={!isSupabaseConfigured}
        superAdmin={isSuper(me)}
      />
      {me.id !== person.id && <DeletePerson id={person.id} name={person.name.split(" ")[0]} />}
    </div>
  );
}
