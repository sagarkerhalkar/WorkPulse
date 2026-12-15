import { redirect } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import { isSupabaseConfigured } from "@/lib/config";
import { getCurrentUser } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  return (
    <div className="relative min-h-screen lg:flex">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute left-1/3 top-[-200px] h-[500px] w-[700px] rounded-full bg-brand-600/15 blur-[140px]" />
        <div className="absolute bottom-[-200px] right-[-100px] h-[500px] w-[500px] rounded-full bg-aqua-500/10 blur-[140px]" />
      </div>
      <Sidebar user={{ name: me.name, title: me.title, role: me.role }} demo={!isSupabaseConfigured} />
      <main className="min-w-0 flex-1 px-5 py-8 md:px-10 lg:py-10">{children}</main>
    </div>
  );
}
