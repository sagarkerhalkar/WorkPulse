import { NextResponse } from "next/server";
import { runDailyEmployeeSummary, runLeadershipDigest, runOverdueAlerts, runWeeklyReport } from "@/lib/jobs";

export const dynamic = "force-dynamic";

const JOBS: Record<string, () => Promise<unknown>> = {
  "daily-summary": runDailyEmployeeSummary, // morning, each employee
  "daily-digest": runLeadershipDigest, // evening, leaders
  overdue: () => runOverdueAlerts(1), // hourly
  weekly: runWeeklyReport, // Monday
};

export async function GET(req: Request, { params }: { params: Promise<{ job: string }> }) {
  const { job } = await params;
  const auth = req.headers.get("authorization");
  if (process.env.CRON_SECRET && auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const run = JOBS[job];
  if (!run) return NextResponse.json({ error: "unknown job" }, { status: 404 });
  const result = await run();
  return NextResponse.json({ job, ok: true, result, at: new Date().toISOString() });
}
