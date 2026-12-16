import { NextResponse } from "next/server";
import { runEscalations, runWeeklyReport } from "@/lib/jobs";

export const dynamic = "force-dynamic";

const JOBS: Record<string, () => Promise<unknown>> = {
  escalations: () => runEscalations(), // every hour: acknowledgement, 48h/24h, missed, +3d, +7d, stale
  weekly: () => runWeeklyReport(), // Monday 9:00 AM IST
};

export async function GET(req: Request, { params }: { params: Promise<{ job: string }> }) {
  const { job } = await params;
  if (process.env.CRON_SECRET && req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const run = JOBS[job];
  if (!run) return NextResponse.json({ error: "unknown job" }, { status: 404 });
  return NextResponse.json({ job, ok: true, result: await run(), at: new Date().toISOString() });
}
