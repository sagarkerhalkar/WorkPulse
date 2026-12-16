"use client";

import { ChevronDown, Plus, Send, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";
import { createTaskAction } from "../actions";

type Opt = { id: string; name: string; sub?: string };

function inDays(d: number, h = 18) {
  const t = new Date(Date.now() + d * 86_400_000);
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(t);
  return `${p}T${String(h).padStart(2, "0")}:00`;
}

export default function NewTaskForm(props: { google: boolean; me: string; assignees: Opt[]; everyone: Opt[]; reviewers: Opt[]; meetings: Opt[]; openTasks: Opt[]; meetingId: string; assigneeId: string }) {
  const [state, action, pending] = useActionState(createTaskAction, null);
  const [assignee, setAssignee] = useState(props.assigneeId);
  const [subs, setSubs] = useState<{ k: number; title: string; date: string }[]>([{ k: 1, title: "", date: "" }]);
  const [docs, setDocs] = useState([{ k: 1 }]);
  const [collab, setCollab] = useState<string[]>([]);
  const [proof, setProof] = useState<"required" | "optional">("optional");

  return (
    <form action={action} className="glass space-y-5 p-4 md:p-6">
      {props.meetingId && <input type="hidden" name="back" value="meeting" />}
      <div>
        <label className="label" htmlFor="title">Task title *</label>
        <input id="title" name="title" required maxLength={160} className="input text-base" placeholder="e.g. Prepare YouTube Content Calendar" />
      </div>
      <div>
        <label className="label" htmlFor="description">Requirements and expected outcome</label>
        <textarea id="description" name="description" rows={3} className="input" placeholder="What exactly should be delivered? What does done look like?" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="assignee_id">Primary assignee *</label>
          <select id="assignee_id" name="assignee_id" required value={assignee} onChange={(e) => setAssignee(e.target.value)} className="input">
            <option value="">Choose one accountable owner</option>
            {props.assignees.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.sub}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="deadline">Deadline (IST) *</label>
          <input id="deadline" name="deadline" type="datetime-local" required defaultValue={inDays(7)} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="priority">Priority</label>
          <select id="priority" name="priority" defaultValue="high" className="input">
            <option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="meeting_id">From meeting</label>
          <select id="meeting_id" name="meeting_id" defaultValue={props.meetingId} className="input">
            <option value="">Not from a meeting</option>
            {props.meetings.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="reviewer_id">Reviewer (approves the work)</label>
          <select id="reviewer_id" name="reviewer_id" defaultValue={props.me} className="input">
            {props.reviewers.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.sub}{p.id === props.me ? " (me)" : ""}</option>)}
          </select>
        </div>
      </div>

      <fieldset>
        <legend className="label">Work proof when submitting</legend>
        <input type="hidden" name="proof" value={proof} />
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
          {([["required", "Proof required", "Owner must attach a link to the finished work (Drive, Sheet, video…) to submit."], ["optional", "Proof optional", "Owner can submit with just a note; a link is welcome but not needed."]] as const).map(([v, t, d]) => (
            <button type="button" key={v} role="radio" aria-checked={proof === v} onClick={() => setProof(v)} className={`rounded-xl border p-3 text-left transition ${proof === v ? "border-brand-400/60 bg-brand-500/15" : "border-white/10 bg-white/[0.02] hover:bg-white/[0.05]"}`}>
              <span className="flex items-center gap-2 text-sm font-medium"><span className={`h-3.5 w-3.5 rounded-full border ${proof === v ? "border-brand-300 bg-brand-400" : "border-white/30"}`} />{t}</span>
              <span className="mt-1 block text-xs text-white/50">{d}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Subtasks / milestones (each with its own deadline)</legend>
        <div className="space-y-2">
          {subs.map((s, i) => (
            <div key={s.k} className="flex gap-2">
              <span className="grid w-6 shrink-0 place-items-center text-xs text-white/35">{i + 1}</span>
              <input name="sub_title" value={s.title} onChange={(e) => setSubs(subs.map((x) => (x.k === s.k ? { ...x, title: e.target.value } : x)))} className="input min-w-0 flex-1" placeholder="e.g. Conduct competitor research" aria-label={`Subtask ${i + 1}`} />
              <input name="sub_deadline" type="datetime-local" value={s.date} onChange={(e) => setSubs(subs.map((x) => (x.k === s.k ? { ...x, date: e.target.value } : x)))} className="input w-[11.5rem] shrink-0 max-sm:w-[9.5rem]" aria-label={`Subtask ${i + 1} deadline`} />
              <button type="button" onClick={() => setSubs(subs.length > 1 ? subs.filter((x) => x.k !== s.k) : [{ k: Date.now(), title: "", date: "" }])} className="grid w-9 shrink-0 place-items-center rounded-lg text-white/40 hover:bg-white/5 hover:text-rose-300" aria-label="Remove subtask"><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setSubs([...subs, { k: Date.now(), title: "", date: "" }])} className="mt-2 inline-flex items-center gap-1.5 text-sm text-brand-200 hover:text-white"><Plus size={15} /> Add milestone</button>
      </fieldset>

      <details className="group rounded-xl border border-white/10 bg-white/[0.02]">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium">More options: collaborators, start date, documents, dependencies <ChevronDown size={16} className="transition group-open:rotate-180" /></summary>
        <div className="grid gap-4 border-t border-white/10 p-4 md:grid-cols-2">
          <div>
            <label className="label">Collaborators (contribute, but don't own)</label>
            {collab.map((c) => <input key={c} type="hidden" name="collaborators" value={c} />)}
            <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-white/10 p-2">
              {props.everyone.filter((p) => p.id !== assignee).map((p) => (
                <label key={p.id} className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm hover:bg-white/5">
                  <input type="checkbox" checked={collab.includes(p.id)} onChange={(e) => setCollab(e.target.checked ? [...collab, p.id] : collab.filter((x) => x !== p.id))} className="accent-brand-500" />
                  <span className="truncate">{p.name}</span><span className="ml-auto truncate text-xs text-white/35">{p.sub}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <div><label className="label" htmlFor="start_date">Start date</label><input id="start_date" name="start_date" type="datetime-local" className="input" /></div>
            <div>
              <label className="label" htmlFor="dependencies">Depends on (must finish first)</label>
              <select id="dependencies" name="dependencies" multiple className="input h-28">{props.openTasks.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
              <p className="mt-1 text-[11px] text-white/35">Hold Ctrl (Windows) or ⌘ (Mac) to pick more than one.</p>
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="label">Supporting documents (Drive, Docs, Sheets links)</label>
            <div className="space-y-2">
              {docs.map((d) => (
                <div key={d.k} className="flex gap-2">
                  <input name="doc_label" className="input w-1/3" placeholder="Label" aria-label="Document label" />
                  <input name="doc_url" className="input min-w-0 flex-1" placeholder="https://docs.google.com/…" aria-label="Document link" inputMode="url" />
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setDocs([...docs, { k: Date.now() }])} className="mt-2 inline-flex items-center gap-1.5 text-sm text-brand-200 hover:text-white"><Plus size={15} /> Add link</button>
          </div>
        </div>
      </details>

      {props.google && (
        <label className="flex items-center gap-2 text-sm text-white/75"><input type="checkbox" name="google_calendar" defaultChecked className="accent-brand-500" /> Add the deadline to the assignee&apos;s Google Calendar (invite with reminder)</label>
      )}
      {state?.error && <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{state.error}</p>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
        <p className="text-xs text-white/40 sm:mr-auto">Assigned date and task ID are recorded automatically.</p>
        <button disabled={pending} className="btn-primary px-6 py-3"><Send size={16} /> {pending ? "Assigning…" : "Assign and notify"}</button>
      </div>
    </form>
  );
}
