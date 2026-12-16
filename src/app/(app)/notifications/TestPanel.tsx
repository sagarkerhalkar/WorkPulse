"use client";

import { BellRing, Play, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { runJobAction, sendTestAction } from "./actions";

export default function TestPanel({ admin }: { admin: boolean }) {
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  const go = (fn: () => Promise<{ ok?: string; error?: string }>) => start(async () => { setMsg(await fn()); router.refresh(); });
  return (
    <section className="glass mb-4 p-4">
      <h2 className="flex items-center gap-2 font-semibold"><BellRing size={17} /> Test notifications</h2>
      <p className="mt-1 text-sm text-white/50">Send yourself a test, or run the reminder check now instead of waiting for the hourly schedule.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button disabled={busy} onClick={() => go(sendTestAction)} className="btn-primary py-2"><Send size={15} /> Send me a test</button>
        {admin && <button disabled={busy} onClick={() => go(() => runJobAction("escalations"))} className="btn-ghost py-2"><Play size={15} /> Run reminder check now</button>}
        {admin && <button disabled={busy} onClick={() => go(() => runJobAction("weekly"))} className="btn-ghost py-2"><Play size={15} /> Send Monday report now</button>}
      </div>
      {msg && <p role="status" className={`mt-3 text-sm ${msg.error ? "text-rose-300" : "text-emerald-300"}`}>{busy ? "Working…" : msg.error ?? msg.ok}</p>}
    </section>
  );
}
