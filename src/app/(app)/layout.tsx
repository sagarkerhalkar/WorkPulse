import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import { isSupabaseConfigured } from "@/lib/config";
import { canAssign, canManagePeople } from "@/lib/permissions";
import { getCurrentUser, listPeople } from "@/lib/people";
import { all } from "@/lib/store";
import { ROLE_LABEL } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  const [inbox, people] = await Promise.all([all("notification_log", { employee_id: me.id, channel: "app" }), isSupabaseConfigured ? Promise.resolve([]) : listPeople()]);
  const order = ["super_admin", "core", "head", "lead", "member"];
  return (
    <AppShell
      me={{ id: me.id, name: me.name, title: me.title, roleLabel: ROLE_LABEL[me.role] + (me.tech_admin ? " · Tech admin" : ""), canAssign: canAssign(me), canTeam: canManagePeople(me) || me.role !== "member" }}
      unread={inbox.filter((n) => !n.read_at).length}
      demo={!isSupabaseConfigured}
      people={people.sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role)).map((p) => ({ id: p.id, name: p.name, roleLabel: ROLE_LABEL[p.role] }))}
    >
      {children}
    </AppShell>
  );
}
