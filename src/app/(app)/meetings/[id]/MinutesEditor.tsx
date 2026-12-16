"use client";

import { Save } from "lucide-react";
import { useState, useTransition } from "react";
import { minutesAction } from "../actions";

export default function MinutesEditor({ id, decisions, minutes, link }: { id: string; decisions: string; minutes: string; link: string }) {
  const [d, setD] = useState(decisions);
  const [m, setM] = useState(minutes);
  const [l, setL] = useState(link);
  const [msg, setMsg] = useState<{ error?: string; ok?: string } | null>(null);
  const [busy, start] = useTransition();
  return (
    <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-3">
      <p className="text-sm font-medium">Update minutes</p>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="block"><span className="label">Key decisions (one per line)</span><textarea value={d} onChange={(e) => setD(e.target.value)} rows={4} className="input" /></label>
        <label className="block"><span className="label">Minutes</span><textarea value={m} onChange={(e) => setM(e.target.value)} rows={4} className="input" /></label>
      </div>
      <label className="block"><span className="label">Minutes document link</span><input value={l} onChange={(e) => setL(e.target.value)} inputMode="url" className="input" placeholder="https://docs.google.com/…" /></label>
      <div className="flex items-center gap-3">
        <button disabled={busy} onClick={() => start(async () => setMsg(await minutesAction(id, d, m, l)))} className="btn-primary"><Save size={15} /> {busy ? "Saving…" : "Save minutes"}</button>
        {msg?.error && <span className="text-sm text-rose-300">{msg.error}</span>}
        {msg?.ok && <span className="text-sm text-emerald-300">{msg.ok}</span>}
      </div>
    </div>
  );
}
