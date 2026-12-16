"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Avatar, Empty } from "./ui";

export type FeedItem = { id: string; who: string; text: string; task: string; code: string; taskId: string; ago: string; tone: "good" | "bad" | "warn" | "info" };
const DOT = { good: "bg-emerald-400", bad: "bg-rose-400", warn: "bg-amber-300", info: "bg-brand-400" };

/** Live-looking activity stream: newest first, animated in. */
export default function ActivityFeed({ items }: { items: FeedItem[] }) {
  if (!items.length) return <Empty>No activity yet.</Empty>;
  return (
    <ol className="relative space-y-3 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-white/10">
      {items.map((it, i) => (
        <motion.li key={it.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i, duration: 0.4 }} className="relative flex gap-3">
          <span className="relative"><Avatar name={it.who} size={30} /><span className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-ink-900 ${DOT[it.tone]}`} /></span>
          <Link href={`/tasks/${it.taskId}`} className="min-w-0 flex-1 rounded-lg transition hover:bg-white/[0.03]">
            <p className="text-sm leading-snug"><b className="font-medium">{it.who.split(" ")[0]}</b> <span className="text-white/60">{it.text}</span></p>
            <p className="truncate text-xs text-white/45"><span className="font-mono">{it.code}</span> · {it.task}</p>
            <p className="text-[10px] text-white/30">{it.ago}</p>
          </Link>
        </motion.li>
      ))}
    </ol>
  );
}
