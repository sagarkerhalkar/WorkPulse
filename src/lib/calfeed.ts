import "server-only";
import { appUrl } from "./notify";
import { listPeople } from "./people";
import { all } from "./store";
import { isOpen, type Employee } from "./types";

/* Personal iCalendar feed: Google Calendar (or Outlook / Apple) subscribes to it and keeps deadlines + meetings in sync. */

const secret = () => process.env.CALENDAR_SECRET || process.env.CRON_SECRET || "command-centre-demo-secret";

async function sign(id: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`cal:${id}`)));
  return [...sig.slice(0, 16)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function feedUrl(id: string) {
  return `${appUrl()}/api/calendar/${id}.${await sign(id)}.ics`;
}

export async function personForToken(token: string): Promise<Employee | null> {
  const [id, sig] = token.replace(/\.ics$/, "").split(".");
  if (!id || !sig || sig !== (await sign(id))) return null;
  return (await listPeople()).find((p) => p.id === id) ?? null;
}

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
function fold(line: string) {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = " " + rest.slice(74);
  }
  out.push(rest);
  return out.join("\r\n");
}

export async function buildIcs(me: Employee) {
  const [tasks, meetings] = await Promise.all([all("tasks"), all("meetings")]);
  const base = appUrl();
  const now = stamp(new Date().toISOString());
  const ev: string[][] = [];
  for (const t of tasks.filter((t) => isOpen(t) && (t.assignee_id === me.id || t.collaborators.includes(me.id)))) {
    const end = t.deadline;
    const start = new Date(+new Date(end) - 30 * 60_000).toISOString();
    ev.push([
      `UID:task-${t.id}@command-centre`, `DTSTAMP:${now}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
      `SUMMARY:${esc(`⏰ Deadline: ${t.title} (${t.code})`)}`, `DESCRIPTION:${esc(`${t.description}\n\n${base}/tasks/${t.id}`)}`, `URL:${base}/tasks/${t.id}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Task deadline", "TRIGGER:-PT24H", "END:VALARM",
    ]);
  }
  for (const m of meetings.filter((m) => m.attendees.includes(me.id) || m.chair_id === me.id) ) {
    const end = m.ends_at ?? new Date(+new Date(m.held_at) + 3_600_000).toISOString();
    ev.push([
      `UID:meeting-${m.id}@command-centre`, `DTSTAMP:${now}`, `DTSTART:${stamp(m.held_at)}`, `DTEND:${stamp(end)}`,
      `SUMMARY:${esc(m.title)}`, `DESCRIPTION:${esc(`${m.agenda}${m.meet_link ? `\n\nGoogle Meet: ${m.meet_link}` : ""}\n\n${base}/meetings/${m.id}`)}`,
      ...(m.location ? [`LOCATION:${esc(m.location)}`] : []), `URL:${base}/meetings/${m.id}`,
    ]);
  }
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Next Toppers//Command Centre//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(`Command Centre · ${me.name}`)}`, "X-WR-TIMEZONE:Asia/Kolkata", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H",
    ...ev.flatMap((e) => ["BEGIN:VEVENT", ...e, "END:VEVENT"]),
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
