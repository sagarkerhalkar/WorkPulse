import { isSupabaseConfigured } from "@/lib/config";
import { redirect } from "next/navigation";
import { countPeople, listEmployees } from "@/lib/repo";
import LoginForm from "./LoginForm";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (isSupabaseConfigured && (await countPeople()) === 0) redirect("/setup"); // first run: create the admin
  const demoUsers = isSupabaseConfigured ? [] : (await listEmployees()).map((e) => ({ id: e.id, name: e.name, title: e.title, role: e.role }));
  return <LoginForm demo={!isSupabaseConfigured} demoUsers={demoUsers} next={next ?? "/dashboard"} />;
}
