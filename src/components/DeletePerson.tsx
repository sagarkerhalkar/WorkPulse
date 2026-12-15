"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { deletePersonAction } from "@/app/(app)/team/actions";

/** Two-step delete (no browser pop-up): first click arms it, second click deletes. */
export default function DeletePerson({ id, name }: { id: string; name: string }) {
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  return (
    <div className="glass mt-6 border-rose-400/20 p-6">
      <h2 className="font-semibold text-rose-200">Delete permanently</h2>
      <p className="mt-1 text-sm text-white/50">Removes {name} and their login for good. This only works for people with no tasks yet, for example someone added by mistake. For someone who has left, untick Active above instead.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {!armed ? (
          <button type="button" onClick={() => setArmed(true)} className="btn-ghost text-rose-200"><Trash2 size={15} /> Delete {name}</button>
        ) : (
          <>
            <button type="button" disabled={busy} onClick={() => start(async () => { const r = await deletePersonAction(id); if (r?.error) setError(r.error); })} className="btn bg-rose-600 text-white hover:bg-rose-500"><Trash2 size={15} /> {busy ? "Deleting…" : "Yes, delete for good"}</button>
            <button type="button" onClick={() => setArmed(false)} className="btn-ghost">Cancel</button>
          </>
        )}
      </div>
      {error && <p className="mt-3 text-sm text-rose-300">{error}</p>}
    </div>
  );
}
