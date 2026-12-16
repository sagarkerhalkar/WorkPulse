"use client";

import { CalendarSync, Check, Copy } from "lucide-react";
import { useState } from "react";

/** One-click subscription: Google Calendar then keeps this person's deadlines and meetings in sync. */
export default function SyncCard({ url, local }: { url: string; local: boolean }) {
  const [copied, setCopied] = useState(false);
  const webcal = url.replace(/^https?:\/\//, "webcal://");
  const google = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;
  return (
    <section className="glass flex flex-wrap items-center gap-3 p-4">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-sky-500/30 to-emerald-400/20 ring-1 ring-white/10"><CalendarSync size={19} className="text-sky-200" /></span>
      <div className="min-w-0 flex-1 basis-60">
        <p className="font-medium">Sync with Google Calendar</p>
        <p className="text-xs text-white/50">Your task deadlines and meetings appear in Google Calendar and stay updated{local ? ". Works once the app is online (not on localhost)." : " (Google refreshes every few hours)."}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={google} target="_blank" rel="noreferrer" className="btn-primary py-2">Add to Google Calendar</a>
        <button onClick={async () => { await navigator.clipboard.writeText(url).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1800); }} className="btn-ghost py-2" title="For Outlook or Apple Calendar">
          {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Copied" : "Copy link"}
        </button>
      </div>
    </section>
  );
}
