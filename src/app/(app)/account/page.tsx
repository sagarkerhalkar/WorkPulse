import { PageHeader } from "@/components/ui";
import { isSupabaseConfigured } from "@/lib/config";
import { getCurrentUser } from "@/lib/repo";
import PasswordForm from "./PasswordForm";

export const metadata = { title: "My account" };

export default async function AccountPage() {
  const me = (await getCurrentUser())!;
  const rows: [string, string][] = [
    ["Name", me.name],
    ["Username", me.username ?? "—"],
    ["Email", me.email],
    ["Access level", me.role === "admin" ? "Admin (sees everything)" : me.role === "manager" ? "Manager (assigns to their team)" : "Employee (own tasks)"],
    ["Department", me.department],
    ["WhatsApp", me.whatsapp ?? "Not set: ask an admin"],
    ["Telegram", me.telegram_chat_id ? "Connected" : "Not connected: open the company bot and send /start " + me.email],
  ];
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="My account" subtitle="Your details and password." />
      <section className="glass divide-y divide-white/5">
        {rows.map(([k, v]) => (
          <div key={k} className="flex flex-wrap justify-between gap-2 px-6 py-4 text-sm"><span className="text-white/45">{k}</span><span className="text-right">{v}</span></div>
        ))}
      </section>
      <p className="mt-3 text-xs text-white/40">To change your name, role or WhatsApp number, ask an admin.</p>
      <PasswordForm demo={!isSupabaseConfigured} />
    </div>
  );
}
