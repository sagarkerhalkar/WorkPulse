import { redirect } from "next/navigation";
import PersonForm from "@/components/PersonForm";
import { departmentNames } from "@/lib/departments";
import { PageHeader } from "@/components/ui";
import { isSupabaseConfigured } from "@/lib/config";
import { getCurrentUser, listPeople } from "@/lib/people";
import { canManagePeople, isSuper } from "@/lib/permissions";
import { addPersonAction } from "../actions";

export const metadata = { title: "Add person" };

export default async function NewPersonPage() {
  const me = (await getCurrentUser())!;
  if (!canManagePeople(me)) redirect("/team");
  const people = await listPeople();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Add a person" subtitle="Create their login with a username and password you choose." />
      <PersonForm
        action={addPersonAction}
        managers={people.filter((p) => p.role !== "member").map((p) => ({ id: p.id, name: p.name, title: p.title }))}
        departments={await departmentNames()}
        demo={!isSupabaseConfigured}
        superAdmin={isSuper(me)}
      />
    </div>
  );
}
