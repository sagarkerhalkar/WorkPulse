"use client";

import { CheckCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { markAllReadAction } from "./actions";

export default function MarkRead() {
  const router = useRouter();
  const [busy, start] = useTransition();
  return <button disabled={busy} onClick={() => start(async () => { await markAllReadAction(); router.refresh(); })} className="btn-ghost py-2"><CheckCheck size={15} /> Mark all read</button>;
}
