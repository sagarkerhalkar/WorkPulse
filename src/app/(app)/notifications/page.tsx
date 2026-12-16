import { CalendarClock, Mail, MessageCircle, Send, Smartphone } from "lucide-react";
import Link from "next/link";
import { Empty, PageHeader, Tabs } from "@/components/ui";
import { channels } from "@/lib/config";
import { fmtDateTime } from "@/lib/format";
import { canManagePeople, isSuper } from "@/lib/permissions";
import { getCurrentUser, listAllPeople } from "@/lib/people";
import { all } from "@/lib/store";
import MarkRead from "./MarkRead";
import TestPanel from "./TestPanel";

export const metadata = { title: "Inbox" };

const RULES: [string, string, string][] = [
  ["New task assigned", "Assignee", "WhatsApp + Email + Dashboard"],
  ["Not acknowledged within 24 hours", "Assignee", "WhatsApp"],
  ["Deadline in 48 hours", "Assignee", "WhatsApp + Email"],
  ["Deadline in 24 hours", "Assignee", "WhatsApp"],
  ["Deadline missed", "Assignee + CEO's Office", "WhatsApp + Email"],
  ["Overdue by 3 days", "Assignee + CEO's Office", "Escalation alert"],
  ["Overdue by 7 days", "CEO + CEO's Office", "Escalation report"],
  ["No progress update for 3 days", "Assignee", "WhatsApp"],
  ["Task submitted", "Reviewer", "Email + Dashboard"],
  ["Changes requested", "Assignee", "WhatsApp + Email"],
  ["Task approved", "Assignee", "Email + Dashboard"],
  ["Deadline modified", "Assignee, reviewer, collaborators", "Email"],
  ["Every Monday, 9:00 AM", "Everyone (org report for CEO's Office)", "Weekly email"],
];

export default async function InboxPage() {
  const me = (await getCurrentUser())!;
  const admin = isSuper(me) || canManagePeople(me);
  const [mine, log, people] = await Promise.all([all("notification_log", { employee_id: me.id, channel: "app" }), admin ? all("notification_log") : Promise.resolve([]), listAllPeople()]);
  const inbox = mine.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 60);
  const unread = inbox.filter((n) => !n.read_at).length;
  const delivery = log.filter((n) => n.channel !== "app").sort((a, b) => b.at.localeCompare(a.at)).slice(0, 60);
  const name = (id: string) => people.find((p) => p.id === id)?.name ?? "—";
  const icon = { email: Mail, whatsapp: MessageCircle, telegram: Send, app: Smartphone };

  const inboxView = inbox.length ? (
    <ul className="divide-y divide-white/5">
      {inbox.map((n) => (
        <li key={n.id}>
          <Link href={n.task_id ? `/tasks/${n.task_id}` : "/dashboard"} className="flex gap-3 py-3 hover:bg-white/[0.02]">
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read_at ? "bg-transparent" : "bg-brand-400"}`} />
            <span className="min-w-0 flex-1"><span className={`block text-sm ${n.read_at ? "text-white/60" : "font-medium"}`}>{n.subject}</span>{n.body && <span className="line-clamp-2 block text-xs text-white/45">{n.body}</span>}<span className="text-[11px] text-white/35">{fmtDateTime(n.at)}</span></span>
          </Link>
        </li>
      ))}
    </ul>
  ) : <Empty>No notifications yet.</Empty>;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Inbox" subtitle={`${unread} unread`} action={unread > 0 && <MarkRead />} />
      <TestPanel admin={admin} />
      <section className="glass min-w-0 p-4 md:p-5">
        <Tabs
          tabs={[
            { key: "inbox", label: "My notifications", count: unread, content: inboxView },
            { key: "rules", label: "Escalation rules", content: (
              <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-sm"><thead className="text-left text-[11px] uppercase tracking-wider text-white/40"><tr><th className="py-2 pr-3 font-medium">Trigger</th><th className="py-2 pr-3 font-medium">Recipient</th><th className="py-2 font-medium">Channel</th></tr></thead>
                <tbody>{RULES.map(([a, b, c]) => <tr key={a} className="border-t border-white/5"><td className="py-2 pr-3">{a}</td><td className="py-2 pr-3 text-white/65">{b}</td><td className="py-2 text-white/65">{c}</td></tr>)}</tbody></table>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-white/40"><CalendarClock size={13} /> Checked every hour (IST). Each reminder is sent once per deadline; changing a deadline re-arms it.</p></div>
            ) },
            ...(admin ? [{ key: "log", label: "Delivery log", content: (
              <div>
                <div className="mb-3 flex flex-wrap gap-2 text-xs">
                  {(["email", "whatsapp", "telegram"] as const).map((c) => <span key={c} className={`rounded-full px-2.5 py-1 capitalize ${channels[c] ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-200"}`}>{c}: {channels[c] ? "connected" : "add API key"}</span>)}
                </div>
                {delivery.length ? <ul className="divide-y divide-white/5">{delivery.map((n) => { const I = icon[n.channel]; return <li key={n.id} className="flex items-center gap-3 py-2 text-sm"><I size={15} className="shrink-0 text-white/45" /><span className="min-w-0 flex-1 truncate"><b className="font-medium">{name(n.employee_id)}</b> <span className="text-white/50">· {n.subject}</span><span className="block text-[11px] text-white/35">{fmtDateTime(n.at)}{n.detail ? ` · ${n.detail}` : ""}</span></span><span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] ${n.status === "sent" ? "bg-emerald-500/15 text-emerald-300" : n.status === "failed" ? "bg-rose-500/15 text-rose-300" : "bg-white/5 text-white/45"}`}>{n.status}</span></li>; })}</ul> : <Empty>Nothing sent yet.</Empty>}
              </div>
            ) }] : []),
          ]}
        />
      </section>
    </div>
  );
}
