import { isSupabaseConfigured } from "@/lib/config";
import { listEmployees } from "@/lib/repo";
import LoginForm from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const demoUsers = isSupabaseConfigured ? [] : (await listEmployees()).map((e) => ({ id: e.id, name: e.name, title: e.title, role: e.role }));
  return <LoginForm demo={!isSupabaseConfigured} demoUsers={demoUsers} next={next ?? "/dashboard"} />;
}
