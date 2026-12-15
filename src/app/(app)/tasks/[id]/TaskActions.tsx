"use client";

import { CheckCircle2, Paperclip, Play, RotateCcw, Star } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import type { ProofKind, Status } from "@/lib/types";
import { addProofAction, reviewAction, updateStatusAction } from "../actions";

export default function TaskActions(props: { taskId: string; status: Status; isOwner: boolean; isAssigner: boolean; hasProof: boolean; reviewed: boolean }) {
  const { taskId, status, isOwner, isAssigner, hasProof, reviewed } = props;
  const [msg, setMsg] = useState<{ error?: string; ok?: string } | null>(null);
  const [note, setNote] = useState("");
  const [busy, start] = useTransition();
  const [kind, setKind] = useState<ProofKind>("link");
  const [proofState, proofAction, proofPending] = useActionState(addProofAction, null);
  const [reviewState, reviewFormAction, reviewPending] = useActionState(reviewAction, null);
  const [rating, setRating] = useState(0);

  const move = (to: Status) => start(async () => setMsg(await updateStatusAction(taskId, to, note)));

  return (
    <aside className="space-y-6">
      {(isOwner || isAssigner) && (
        <section className="glass p-6">
          <h2 className="mb-4 font-semibold">Update status</h2>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Add a note (optional)" className="input mb-3" />
          <div className="grid gap-2">
            {isOwner && (status === "not_started" || status === "rework") && (
              <button disabled={busy} onClick={() => move("in_progress")} className="btn-ghost"><Play size={16} /> Start working</button>
            )}
            {isOwner && status !== "completed" && (
              <button disabled={busy || !hasProof} onClick={() => move("completed")} className="btn-primary"><CheckCircle2 size={16} /> Mark as completed</button>
            )}
            {isOwner && status !== "completed" && !hasProof && <p className="text-xs text-white/45">Add proof below to enable completion.</p>}
            {isAssigner && status === "completed" && (
              <button disabled={busy} onClick={() => move("rework")} className="btn-ghost text-amber-200"><RotateCcw size={16} /> Send back for rework</button>
            )}
            {!isOwner && status !== "completed" && <p className="text-sm text-white/45">Waiting for the owner to finish. They get automatic reminders every morning.</p>}
          </div>
          {msg?.error && <p className="mt-3 text-sm text-rose-300">{msg.error}</p>}
          {msg?.ok && <p className="mt-3 text-sm text-emerald-300">{msg.ok}</p>}
        </section>
      )}

      {isOwner && status !== "completed" && (
        <form action={proofAction} className="glass p-6">
          <h2 className="mb-4 flex items-center gap-2 font-semibold"><Paperclip size={17} /> Add proof</h2>
          <input type="hidden" name="task_id" value={taskId} />
          <input type="hidden" name="kind" value={kind} />
          <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-white/[0.03] p-1 text-sm">
            {(["link", "photo", "video"] as ProofKind[]).map((k) => (
              <button type="button" key={k} onClick={() => setKind(k)} className={`rounded-lg py-1.5 capitalize ${kind === k ? "bg-white/10 text-white" : "text-white/50"}`}>{k}</button>
            ))}
          </div>
          <input name="label" placeholder="Short label, e.g. Final creatives" className="input mb-3" />
          <input name="url" placeholder="https://drive.google.com/…" className="input mb-3" />
          {kind !== "link" && <input name="file" type="file" accept={kind === "photo" ? "image/*" : "video/*"} className="mb-3 block w-full text-xs text-white/60 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-white" />}
          <button disabled={proofPending} className="btn-ghost w-full">{proofPending ? "Saving…" : "Attach proof"}</button>
          {proofState?.error && <p className="mt-3 text-sm text-rose-300">{proofState.error}</p>}
          {proofState?.ok && <p className="mt-3 text-sm text-emerald-300">{proofState.ok}</p>}
        </form>
      )}

      {isAssigner && status === "completed" && !reviewed && (
        <form action={reviewFormAction} className="glass p-6">
          <h2 className="mb-4 flex items-center gap-2 font-semibold"><Star size={17} /> Rate the work</h2>
          <input type="hidden" name="task_id" value={taskId} />
          <input type="hidden" name="rating" value={rating} />
          <div className="mb-4 flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} onClick={() => setRating(n)} aria-label={`${n} stars`} className="transition hover:scale-110">
                <Star size={28} className={n <= rating ? "fill-amber-300 text-amber-300" : "text-white/25"} />
              </button>
            ))}
          </div>
          <textarea name="comment" rows={3} placeholder="Feedback for the owner" className="input mb-3" />
          <button disabled={reviewPending} className="btn-primary w-full">{reviewPending ? "Saving…" : "Save review"}</button>
          {reviewState?.error && <p className="mt-3 text-sm text-rose-300">{reviewState.error}</p>}
          {reviewState?.ok && <p className="mt-3 text-sm text-emerald-300">{reviewState.ok}</p>}
        </form>
      )}
    </aside>
  );
}
