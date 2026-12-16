import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/config";
import { countPeople, listPeople } from "@/lib/people";
import { ROLE_LABEL } from "@/lib/types";
import LoginForm from "./LoginForm";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (isSupabaseConfigured && (await countPeople()) === 0) redirect("/setup");
  const order = ["super_admin", "core", "head", "lead", "member"];
  const demoUsers = isSupabaseConfigured
    ? []
    : (await listPeople()).sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role)).map((e) => ({ id: e.id, name: e.name, title: e.title, role: ROLE_LABEL[e.role] }));
  return <LoginForm demo={!isSupabaseConfigured} demoUsers={demoUsers} next={next ?? "/dashboard"} />;
}
