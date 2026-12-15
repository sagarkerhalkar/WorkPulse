import { redirect } from "next/navigation";
import PersonForm from "@/components/PersonForm";
import { PageHeader } from "@/components/ui";
import { isSupabaseConfigured } from "@/lib/config";
import { getCurrentUser, listEmployees } from "@/lib/repo";
import { addPersonAction } from "../actions";

export const metadata = { title: "Add person" };

export default async function NewPersonPage() {
  const me = (await getCurrentUser())!;
  if (me.role !== "admin") redirect("/team");
  const people = await listEmployees();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Add a person" subtitle="Create their login with a username and password you choose." />
      <PersonForm
        action={addPersonAction}
        managers={people.filter((p) => p.role !== "employee").map((p) => ({ id: p.id, name: p.name, title: p.title }))}
        departments={[...new Set(people.map((p) => p.department))].sort()}
        demo={!isSupabaseConfigured}
      />
    </div>
  );
}
