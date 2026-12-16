import "server-only";
import { APP_NAME, ORG_NAME, channels } from "./config";
import { all, insert } from "./store";
import type { Channel, Employee } from "./types";

/**
 * Delivery on: in-app inbox (always), Email (Resend), WhatsApp (official Business Platform API), Telegram (bot).
 * Channels that aren't configured are skipped and logged, so nothing breaks in demo/dev.
 * `dedupe` makes time-based reminders fire once even though the job runs every hour.
 */

export interface Message {
  kind: string;
  subject: string;
  text: string;
  html?: string;
  taskId?: string | null;
  whatsappTemplate?: { name: string; params: string[] }; // business-initiated WhatsApp needs a Meta-approved template
}

export const appUrl = () => process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

async function sendEmail(to: string, m: Message) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject: m.subject, html: m.html ?? emailLayout(m.subject, `<p>${escapeHtml(m.text).replace(/\n/g, "<br/>")}</p>`), text: m.text }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

async function sendTelegram(chatId: string, m: Message) {
  const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: `${m.subject}\n\n${m.text}`, disable_web_page_preview: true }),
  });
  if (!res.ok) throw new Error(`Telegram ${res.status}: ${await res.text()}`);
}

async function sendWhatsApp(phone: string, m: Message) {
  const to = phone.replace(/[^\d]/g, "");
  const body = m.whatsappTemplate
    ? {
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: m.whatsappTemplate.name,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" },
          components: [{ type: "body", parameters: m.whatsappTemplate.params.map((text) => ({ type: "text", text })) }],
        },
      }
    : { messaging_product: "whatsapp", to, type: "text", text: { body: `${m.subject}\n\n${m.text}` } };
  const res = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`WhatsApp ${res.status}: ${await res.text()}`);
}

/** Has this reminder already gone out? */
export async function alreadySent(dedupe: string) {
  return (await all("notification_log", { dedupe_key: dedupe })).length > 0;
}

/**
 * Sends one message to one person on the chosen channels (in-app is always included).
 * Pass `dedupe` for time-based reminders so the hourly job never repeats them.
 */
export async function notify(person: Employee, m: Message, via: Exclude<Channel, "app">[], dedupe?: string) {
  if (dedupe && (await alreadySent(`${dedupe}:${person.id}`))) return;
  const key = dedupe ? `${dedupe}:${person.id}` : null;
  const base = { employee_id: person.id, task_id: m.taskId ?? null, kind: m.kind, subject: m.subject, body: m.text, read_at: null, at: new Date().toISOString() };
  await insert("notification_log", { ...base, channel: "app", status: "sent", detail: null, dedupe_key: key });

  const jobs: [Exclude<Channel, "app">, string | null, boolean, () => Promise<void>][] = [
    ["email", person.email, channels.email, () => sendEmail(person.email, m)],
    ["whatsapp", person.whatsapp, channels.whatsapp, () => sendWhatsApp(person.whatsapp!, m)],
    ["telegram", person.telegram_chat_id, channels.telegram, () => sendTelegram(person.telegram_chat_id!, m)],
  ];
  // Telegram is a free extra: used whenever the person has linked it.
  const wanted = (c: Exclude<Channel, "app">) => via.includes(c) || (c === "telegram" && Boolean(person.telegram_chat_id));
  await Promise.all(
    jobs.filter(([c]) => wanted(c)).map(async ([channel, address, enabled, run]) => {
      const row = { ...base, channel, dedupe_key: null };
      if (!address) return insert("notification_log", { ...row, status: "skipped", detail: "No address on profile" });
      if (!enabled) return insert("notification_log", { ...row, status: "skipped", detail: "Channel not configured" });
      try {
        await run();
        await insert("notification_log", { ...row, status: "sent", detail: null });
      } catch (e) {
        await insert("notification_log", { ...row, status: "failed", detail: String(e).slice(0, 500) });
      }
    }),
  );
}

/* ---------------------------------------------------------------- email UI */

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function emailLayout(title: string, inner: string, cta = { label: `Open ${APP_NAME}`, path: "/dashboard" }) {
  return `<!doctype html><html><body style="margin:0;background:#f4f5fb;font-family:Inter,Segoe UI,Arial,sans-serif;color:#11142a">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
  <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden">
  <tr><td style="background:#0b1020;padding:24px 28px;color:#fff">
    <div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;opacity:.75">${ORG_NAME} · ${APP_NAME}</div>
    <div style="font-size:20px;font-weight:600;margin-top:6px">${escapeHtml(title)}</div></td></tr>
  <tr><td style="padding:24px 28px;font-size:15px;line-height:1.6">${inner}
    <p style="margin-top:24px"><a href="${appUrl()}${cta.path}" style="background:#4f46e5;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:600">${escapeHtml(cta.label)}</a></p></td></tr>
  <tr><td style="padding:16px 28px;background:#fafbff;color:#6b7194;font-size:12px">Automated message from the ${ORG_NAME} ${APP_NAME}. Times are in IST.</td></tr>
  </table></td></tr></table></body></html>`;
}

export function emailTable(rows: string[][], head: string[]) {
  const th = head.map((h) => `<th align="left" style="padding:8px 10px;font-size:12px;color:#6b7194;border-bottom:1px solid #e7e9f5">${h}</th>`).join("");
  const tr = rows.map((r) => `<tr>${r.map((c) => `<td style="padding:8px 10px;border-bottom:1px solid #f0f1f8;font-size:14px">${c}</td>`).join("")}</tr>`).join("");
  return `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:12px 0"><tr>${th}</tr>${tr}</table>`;
}

export function statTiles(items: [string, string | number, string?][]) {
  return `<table width="100%" cellpadding="0" cellspacing="8" style="margin:8px 0"><tr>${items
    .map(([k, v, c]) => `<td style="background:#f6f7fc;border-radius:12px;padding:12px"><div style="font-size:12px;color:#6b7194">${k}</div><div style="font-size:24px;font-weight:700;color:${c ?? "#11142a"}">${v}</div></td>`)
    .join("")}</tr></table>`;
}
