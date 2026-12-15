"use client";

import { KeyRound } from "lucide-react";
import { useActionState } from "react";
import { changeMyPasswordAction } from "../team/actions";

export default function PasswordForm({ demo }: { demo: boolean }) {
  const [state, action, pending] = useActionState(changeMyPasswordAction, null);
  return (
    <form action={action} className="glass mt-6 space-y-4 p-6">
      <h2 className="flex items-center gap-2 font-semibold"><KeyRound size={17} /> Change my password</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <div><label className="label">New password</label><input name="password" type="password" minLength={8} required autoComplete="new-password" className="input" /></div>
        <div><label className="label">Type it again</label><input name="confirm" type="password" minLength={8} required autoComplete="new-password" className="input" /></div>
      </div>
      {demo && <p className="text-xs text-amber-200/80">Demo mode: passwords start working once the database is connected.</p>}
      {state?.error && <p className="text-sm text-rose-300">{state.error}</p>}
      {state?.ok && <p className="text-sm text-emerald-300">{state.ok}</p>}
      <button disabled={pending} className="btn-primary">{pending ? "Saving…" : "Update password"}</button>
    </form>
  );
}
