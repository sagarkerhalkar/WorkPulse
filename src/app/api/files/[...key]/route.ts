import { NextResponse } from "next/server";
import { openProofFile, taskIdFromKey } from "@/lib/files";
import { getCurrentUser } from "@/lib/people";
import { one } from "@/lib/store";
import { canView } from "@/lib/tasks";

export const dynamic = "force-dynamic";

/** Opens a work-proof file only for people who can see the task. */
export async function GET(_: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const key = (await params).key.map(decodeURIComponent).join("/");
  const task = await one("tasks", taskIdFromKey(key));
  if (!task || !(await canView(me, task))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const f = await openProofFile(key);
  if (!f) return NextResponse.json({ error: "File not found (demo files reset when the server restarts)" }, { status: 404 });
  if ("redirect" in f) return NextResponse.redirect(f.redirect);
  const name = key.split("/").pop()!.replace(/^[^-]+-[^-]+-[^-]+-[^-]+-[^-]+-/, "");
  return new NextResponse(f.data as unknown as BodyInit, { headers: { "Content-Type": f.type, "Content-Disposition": `inline; filename="${name}"`, "Cache-Control": "private, max-age=300" } });
}
