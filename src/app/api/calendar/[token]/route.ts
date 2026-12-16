import { NextResponse } from "next/server";
import { buildIcs, personForToken } from "@/lib/calfeed";

export const dynamic = "force-dynamic";

/** Private calendar feed (the link contains a signature, so only its owner can use it). */
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const me = await personForToken((await params).token);
  if (!me) return NextResponse.json({ error: "Invalid calendar link" }, { status: 404 });
  return new NextResponse(await buildIcs(me), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="command-centre.ics"', "Cache-Control": "private, max-age=900" },
  });
}
