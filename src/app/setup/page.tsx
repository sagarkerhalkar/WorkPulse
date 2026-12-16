import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/config";
import { countPeople } from "@/lib/people";
import SetupForm from "./SetupForm";

export const metadata = { title: "First-time setup" };
export const dynamic = "force-dynamic";

export default async function SetupPage() {
  if (!isSupabaseConfigured || (await countPeople()) > 0) redirect("/login");
  return <SetupForm />;
}
