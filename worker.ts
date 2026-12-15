/**
 * Cloudflare Workers entry point.
 * Serves the Next.js app (built by OpenNext) and runs the scheduled jobs with Cron Triggers.
 */
// @ts-ignore `.open-next/worker.js` is generated at build time
import { default as handler } from "./.open-next/worker.js";

// Must match "triggers.crons" in wrangler.jsonc (times are UTC; IST = UTC + 5:30)
const JOBS: Record<string, string> = {
  "30 3 * * 1-6": "daily-summary", // 9:00 AM IST, Mon-Sat
  "30 13 * * 1-6": "daily-digest", // 7:00 PM IST, Mon-Sat
  "0 * * * *": "overdue", // every hour
  "35 3 * * 1": "weekly", // 9:05 AM IST, Monday
};

type Env = { CRON_SECRET?: string; NEXT_PUBLIC_APP_URL?: string };

export default {
  fetch: handler.fetch,

  async scheduled(event: { cron: string }, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) {
    const job = JOBS[event.cron];
    if (!job) return;
    const base = env.NEXT_PUBLIC_APP_URL || "https://workpulse.local";
    const req = new Request(`${base}/api/cron/${job}`, { headers: { authorization: `Bearer ${env.CRON_SECRET ?? ""}` } });
    ctx.waitUntil(handler.fetch(req, env, ctx));
  },
};
