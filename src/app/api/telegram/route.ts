import { NextResponse } from "next/server";
import { linkTelegram, listPeople } from "@/lib/people";

/**
 * Telegram webhook. An employee opens the bot and sends:  /start their@email.com
 * We store their chat id so reminders reach them on Telegram.
 * Register once: https://api.telegram.org/bot<TOKEN>/setWebhook?url=<APP_URL>/api/telegram&secret_token=<CRON_SECRET>
 */
export async function POST(req: Request) {
  if (process.env.CRON_SECRET && req.headers.get("x-telegram-bot-api-secret-token") !== process.env.CRON_SECRET) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const update = await req.json();
  const msg = update?.message;
  const chatId = msg?.chat?.id ? String(msg.chat.id) : null;
  const text: string = msg?.text ?? "";
  if (!chatId) return NextResponse.json({ ok: true });

  const email = text.replace("/start", "").trim().toLowerCase();
  const person = (await listPeople()).find((e) => e.email.toLowerCase() === email);
  const reply = person
    ? `Linked! Hi ${person.name.split(" ")[0]}, you will now receive Command Centre task alerts here.`
    : "Welcome to the Next Toppers Command Centre. Send /start followed by your work email to link your account.";
  if (person) await linkTelegram(person.id, chatId);
  if (process.env.TELEGRAM_BOT_TOKEN) {
    await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: reply }),
    });
  }
  return NextResponse.json({ ok: true });
}
