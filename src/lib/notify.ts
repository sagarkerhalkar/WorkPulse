import "server-only";
import { APP_NAME, ORG_NAME, channels } from "./config";
import { logNotification } from "./repo";
import type { Channel, Employee } from "./types";

/**
 * Multi-channel delivery: Email (Resend), Telegram (Bot API), WhatsApp (Meta Cloud API).
 * A channel that is not configured is skipped and logged, so nothing crashes in demo/dev.
 */

export interface Message {
  kind: string; // task_assigned | daily_summary | daily_digest | overdue_alert | weekly_report | task_completed | rework
  subject: string;
  text: string; // plain text for WhatsApp / Telegram
  html?: string; // rich version for email
  whatsappTemplate?: { name: string; params: string[] }; // business-initiated WhatsApp needs an approved template
}

const appUrl = () => process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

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
    body: JSON.stringify({ chat_id: chatId, text: `*${m.subject}*\n\n${m.text}`, parse_mode: "Markdown", disable_web_page_preview: true }),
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

/** Sends a message to one person on every channel they have set up. */
export async function notify(person: Employee, m: Message, only?: Channel[]) {
  const want = (c: Channel) => !only || only.includes(c);
  const jobs: [Channel, string | null, boolean, () => Promise<void>][] = [
    ["email", person.email, channels.email, () => sendEmail(person.email, m)],
    ["telegram", person.telegram_chat_id, channels.telegram, () => sendTelegram(person.telegram_chat_id!, m)],
    ["whatsapp", person.whatsapp, channels.whatsapp, () => sendWhatsApp(person.whatsapp!, m)],
  ];
  await Promise.all(
    jobs.filter(([c]) => want(c)).map(async ([channel, address, enabled, run]) => {
      const base = { employee_id: person.id, channel, kind: m.kind, subject: m.subject };
      if (!address) return logNotification({ ...base, status: "skipped", detail: "No address on profile" });
      if (!enabled) return logNotification({ ...base, status: "skipped", detail: "Channel not configured" });
      try {
        await run();
        await logNotification({ ...base, status: "sent", detail: null });
      } catch (e) {
        await logNotification({ ...base, status: "failed", detail: String(e).slice(0, 500) });
      }
    }),
  );
}

/* ---------------------------------------------------------------- email UI */

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function emailLayout(title: string, inner: string) {
  return `<!doctype html><html><body style="margin:0;background:#f4f5fb;font-family:Inter,Segoe UI,Arial,sans-serif;color:#11142a">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
  <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px rgba(17,20,42,.08)">
  <tr><td style="background:linear-gradient(135deg,#4f46e5,#06b6d4);padding:28px 32px;color:#fff">
    <div style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;opacity:.85">${ORG_NAME} · ${APP_NAME}</div>
    <div style="font-size:22px;font-weight:600;margin-top:6px">${escapeHtml(title)}</div></td></tr>
  <tr><td style="padding:28px 32px;font-size:15px;line-height:1.6">${inner}
    <p style="margin-top:28px"><a href="${appUrl()}/dashboard" style="background:#4f46e5;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">Open ${APP_NAME}</a></p></td></tr>
  <tr><td style="padding:18px 32px;background:#fafbff;color:#6b7194;font-size:12px">You receive this because you are part of ${ORG_NAME}. Automated message from ${APP_NAME}.</td></tr>
  </table></td></tr></table></body></html>`;
}

export function emailTable(rows: string[][], head: string[]) {
  const th = head.map((h) => `<th align="left" style="padding:8px 10px;font-size:12px;color:#6b7194;border-bottom:1px solid #e7e9f5">${h}</th>`).join("");
  const tr = rows
    .map((r) => `<tr>${r.map((c) => `<td style="padding:8px 10px;border-bottom:1px solid #f0f1f8;font-size:14px">${c}</td>`).join("")}</tr>`)
    .join("");
  return `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:12px 0"><tr>${th}</tr>${tr}</table>`;
}

export { appUrl };
