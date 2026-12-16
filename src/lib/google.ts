import "server-only";

/**
 * Google Calendar integration (works on Node and Cloudflare Workers: WebCrypto only, no SDK).
 *
 * Setup (IT, one time): Google Cloud -> create a service account -> enable "Google Calendar API"
 * -> in Google Workspace Admin, give the service account domain-wide delegation for the scope
 *    https://www.googleapis.com/auth/calendar
 * -> set GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY, GOOGLE_IMPERSONATE_EMAIL (e.g. the CEO's Office
 *    mailbox that "sends" invites) and optionally GOOGLE_CALENDAR_ID (default: that person's primary calendar).
 * Without delegation Google does not allow a service account to invite people, so invites need it.
 */

export const googleConfigured = Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY && process.env.GOOGLE_IMPERSONATE_EMAIL);
const CAL = () => encodeURIComponent(process.env.GOOGLE_CALENDAR_ID || "primary");
const API = "https://www.googleapis.com/calendar/v3";

const b64url = (b: ArrayBuffer | Uint8Array | string) => {
  const bytes = typeof b === "string" ? new TextEncoder().encode(b) : b instanceof Uint8Array ? b : new Uint8Array(b);
  let s = "";
  bytes.forEach((x) => (s += String.fromCharCode(x)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

let cached: { token: string; exp: number } | null = null;

async function accessToken(): Promise<string> {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const pem = (process.env.GOOGLE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n");
  const der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const iat = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = b64url(
    JSON.stringify({ iss: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL, sub: process.env.GOOGLE_IMPERSONATE_EMAIL, scope: "https://www.googleapis.com/auth/calendar", aud: "https://oauth2.googleapis.com/token", iat, exp: iat + 3600 }),
  );
  const sig = b64url(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${head}.${body}`)));
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${body}.${sig}` }),
  });
  if (!res.ok) throw new Error(`Google auth ${res.status}: ${await res.text()}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}

export interface CalEvent {
  summary: string;
  description: string;
  start: string; // ISO
  end: string; // ISO
  attendees: string[]; // emails
  location?: string | null;
  meet?: boolean;
}

function body(e: CalEvent) {
  return {
    summary: e.summary,
    description: e.description,
    location: e.location ?? undefined,
    start: { dateTime: e.start, timeZone: "Asia/Kolkata" },
    end: { dateTime: e.end, timeZone: "Asia/Kolkata" },
    attendees: [...new Set(e.attendees)].map((email) => ({ email })),
    reminders: { useDefault: false, overrides: [{ method: "popup", minutes: 30 }, { method: "email", minutes: 24 * 60 }] },
    ...(e.meet ? { conferenceData: { createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: "hangoutsMeet" } } } } : {}),
  };
}

/** Creates the event and emails invites to attendees. Returns ids/links to store. */
export async function createCalendarEvent(e: CalEvent): Promise<{ id: string; link: string; meet: string | null }> {
  const res = await fetch(`${API}/calendars/${CAL()}/events?sendUpdates=all&conferenceDataVersion=1`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body(e)),
  });
  if (!res.ok) throw new Error(`Google Calendar ${res.status}: ${await res.text()}`);
  const j = (await res.json()) as { id: string; htmlLink: string; hangoutLink?: string };
  return { id: j.id, link: j.htmlLink, meet: j.hangoutLink ?? null };
}

export async function updateCalendarEvent(id: string, patch: Partial<CalEvent>) {
  const b: Record<string, unknown> = {};
  if (patch.summary) b.summary = patch.summary;
  if (patch.description) b.description = patch.description;
  if (patch.start) b.start = { dateTime: patch.start, timeZone: "Asia/Kolkata" };
  if (patch.end) b.end = { dateTime: patch.end, timeZone: "Asia/Kolkata" };
  if (patch.attendees) b.attendees = [...new Set(patch.attendees)].map((email) => ({ email }));
  const res = await fetch(`${API}/calendars/${CAL()}/events/${encodeURIComponent(id)}?sendUpdates=all`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify(b),
  });
  if (!res.ok) throw new Error(`Google Calendar ${res.status}: ${await res.text()}`);
}

export async function deleteCalendarEvent(id: string) {
  const res = await fetch(`${API}/calendars/${CAL()}/events/${encodeURIComponent(id)}?sendUpdates=all`, { method: "DELETE", headers: { Authorization: `Bearer ${await accessToken()}` } });
  if (!res.ok && res.status !== 410 && res.status !== 404) throw new Error(`Google Calendar ${res.status}`);
}

/* ------------------------------------------------ works with zero setup */

const gdate = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** "Add to Google Calendar" link (opens Google Calendar with the event pre-filled). */
export function googleAddLink(e: { title: string; start: string; end: string; details?: string; location?: string | null; guests?: string[] }) {
  const p = new URLSearchParams({ action: "TEMPLATE", text: e.title, dates: `${gdate(e.start)}/${gdate(e.end)}`, details: e.details ?? "", ctz: "Asia/Kolkata" });
  if (e.location) p.set("location", e.location);
  if (e.guests?.length) p.set("add", e.guests.join(","));
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
