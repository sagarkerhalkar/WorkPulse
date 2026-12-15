import { format } from "date-fns";
import { CalendarClock, Mail, MessageCircle, Send } from "lucide-react";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { channels } from "@/lib/config";
import { getCurrentUser, listEmployees, listNotifications } from "@/lib/repo";

export const metadata = { title: "Notifications" };

const SCHEDULE = [
  ["Instantly", "New task alert to the owner; completion alert to the assigner; rework alert to the owner"],
  ["Every morning, 9:00 AM", "Each person gets their own pending and overdue list"],
  ["Every hour", "Overdue alert to the owner and assigner when a deadline passes"],
  ["Every evening, 7:00 PM", "Team digest to the CEO, directors and managers"],
  ["Every Monday, 9:00 AM", "Weekly report email to everyone, with team tables for leaders"],
];

export default async function NotificationsPage() {
  const me = (await getCurrentUser())!;
  if (me.role === "employee") redirect("/dashboard");
  const [log, people] = await Promise.all([listNotifications(80), listEmployees()]);
  const name = (id: string) => people.find((p) => p.id === id)?.name ?? "—";
  const icons = { email: Mail, whatsapp: MessageCircle, telegram: Send };

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Notifications" subtitle="What goes out automatically, and a log of every message sent." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-6">
          <section className="glass p-6">
            <h2 className="mb-4 font-semibold">Channels</h2>
            <div className="space-y-3">
              {([["email", "Email", "Resend"], ["whatsapp", "WhatsApp", "Meta Cloud API"], ["telegram", "Telegram", "Bot API"]] as const).map(([k, label, via]) => {
                const Icon = icons[k];
                return (
                  <div key={k} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-3">
                    <Icon size={18} className="text-white/70" />
                    <div className="flex-1"><p className="text-sm font-medium">{label}</p><p className="text-xs text-white/40">via {via}</p></div>
                    <span className={`rounded-full px-2.5 py-1 text-xs ${channels[k] ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-200"}`}>{channels[k] ? "Connected" : "Add API key"}</span>
                  </div>
                );
              })}
            </div>
          </section>
          <section className="glass p-6">
            <h2 className="mb-4 flex items-center gap-2 font-semibold"><CalendarClock size={17} /> Schedule (IST)</h2>
            <ul className="space-y-4">
              {SCHEDULE.map(([when, what]) => (
                <li key={when} className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-aqua-400" /><div><p className="text-sm font-medium">{when}</p><p className="text-sm text-white/50">{what}</p></div></li>
              ))}
            </ul>
          </section>
        </div>
        <section className="glass overflow-hidden">
          <h2 className="p-6 pb-2 font-semibold">Delivery log</h2>
          <ul className="divide-y divide-white/5">
            {log.map((n) => {
              const Icon = icons[n.channel];
              return (
                <li key={n.id} className="flex items-center gap-3 px-6 py-3 text-sm">
                  <Icon size={16} className="shrink-0 text-white/50" />
                  <div className="min-w-0 flex-1"><p className="truncate"><span className="font-medium">{name(n.employee_id)}</span> <span className="text-white/45">· {n.subject}</span></p><p className="text-xs text-white/35">{format(new Date(n.at), "d MMM, h:mm a")}{n.detail ? ` · ${n.detail}` : ""}</p></div>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${n.status === "sent" ? "bg-emerald-500/15 text-emerald-300" : n.status === "failed" ? "bg-rose-500/15 text-rose-300" : "bg-white/5 text-white/45"}`}>{n.status}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
