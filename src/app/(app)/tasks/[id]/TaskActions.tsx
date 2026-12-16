"use client";

import { AlertOctagon, CalendarClock, CheckCircle2, Hand, Link2, MessageSquare, Paperclip, Pause, Pencil, Play, RotateCcw, Send, ThumbsUp, XCircle } from "lucide-react";
import { useRef, useState, useTransition, type ReactNode } from "react";
import type { Priority, Status } from "@/lib/types";
import * as A from "../actions";

type Can = { owner: boolean; collab: boolean; approve: boolean; deadline: boolean; cancel: boolean; hold: boolean; decide: boolean };
type Pending = { id: string; to: string; reason: string; by: string } | null;
type Opt = { id: string; name: string };
type Edit = { title: string; description: string; priority: Priority; assignee_id: string; reviewer_id: string; collaborators: string[]; proof_required: boolean; assignees: Opt[]; reviewers: Opt[] } | null;
type Panel = null | "proof" | "edit" | "submit" | "update" | "blocker" | "extension" | "changes" | "approve" | "deadline" | "cancel" | "hold" | "doc" | "reject";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="label">{label}</span>{children}</label>;
}

/** Context-aware action panel: shows only what this person may do at this stage of the lifecycle. */
export default function TaskActions({ id, status, hasDeliverable, proofRequired, edit, late, pending, can }: { id: string; status: Status; deadline: string; hasDeliverable: boolean; proofRequired: boolean; edit: Edit; late: boolean; pending: Pending; can: Can }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [msg, setMsg] = useState<{ error?: string; ok?: string } | null>(null);
  const [busy, start] = useTransition();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [c, setC] = useState("");
  const [ed, setEd] = useState(edit);
  const [note, setNote] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const fd = (extra: Record<string, string>) => {
    const f = new FormData();
    f.set("id", id);
    Object.entries(extra).forEach(([k, v]) => f.set(k, v));
    const file = fileRef.current?.files?.[0];
    if (file) f.set("file", file);
    return f;
  };
  const filePicker = (
    <Field label="Or upload a file (photo, video, PDF, document · max 25 MB)">
      <input ref={fileRef} type="file" accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt,.zip" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")} className="block w-full text-xs text-white/60 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-white" />
      {fileName && <span className="mt-1 block truncate text-[11px] text-white/45">{fileName}</span>}
    </Field>
  );
  const clearFile = () => { if (fileRef.current) fileRef.current.value = ""; setFileName(""); };

  const go = (fn: () => Promise<A.Result>) =>
    start(async () => {
      const r = await fn();
      setMsg(r);
      if (!r?.error) { setPanel(null); setA(""); setB(""); setC(""); }
    });
  const open = (p: Panel) => { setPanel(panel === p ? null : p); setMsg(null); };
  const closed = status === "approved" || status === "cancelled";
  const working = ["acknowledged", "in_progress", "changes_requested", "assigned"].includes(status);

  const Btn = ({ p, icon: Icon, children, primary, onClick, danger }: { p?: Panel; icon: typeof Play; children: ReactNode; primary?: boolean; onClick?: () => void; danger?: boolean }) => (
    <button type="button" disabled={busy} onClick={onClick ?? (() => open(p!))} className={`${primary ? "btn-primary" : "btn-ghost"} w-full justify-start ${danger ? "text-rose-200" : ""} ${p && panel === p ? "ring-1 ring-brand-400/50" : ""}`}>
      <Icon size={16} /> {children}
    </button>
  );
  const confirm = (label: string, onClick: () => void, tone: "primary" | "danger" = "primary") => (
    <div className="flex gap-2"><button disabled={busy} onClick={onClick} className={tone === "danger" ? "btn flex-1 bg-rose-600 text-white hover:bg-rose-500" : "btn-primary flex-1"}>{busy ? "Saving…" : label}</button><button onClick={() => setPanel(null)} className="btn-ghost">Cancel</button></div>
  );

  const form: Record<Exclude<Panel, null>, ReactNode> = {
    edit: ed && (
      <>
        <Field label="Title"><input value={ed.title} onChange={(e) => setEd({ ...ed, title: e.target.value })} className="input" /></Field>
        <Field label="Details"><textarea value={ed.description} onChange={(e) => setEd({ ...ed, description: e.target.value })} rows={3} className="input" /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Priority"><select value={ed.priority} onChange={(e) => setEd({ ...ed, priority: e.target.value as Priority })} className="input"><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></Field>
          <Field label="Work proof"><select value={ed.proof_required ? "r" : "o"} onChange={(e) => setEd({ ...ed, proof_required: e.target.value === "r" })} className="input"><option value="r">Required</option><option value="o">Optional</option></select></Field>
        </div>
        <Field label="Assigned to (reassign)"><select value={ed.assignee_id} onChange={(e) => setEd({ ...ed, assignee_id: e.target.value })} className="input">{ed.assignees.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <Field label="Reviewer"><select value={ed.reviewer_id} onChange={(e) => setEd({ ...ed, reviewer_id: e.target.value })} className="input">{ed.reviewers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <p className="text-[11px] text-white/40">Reassigning notifies the new owner and asks them to acknowledge. Use “Change deadline” for dates, so the original stays on record.</p>
        {confirm("Save changes", () => go(() => A.editTaskAction(id, { title: ed.title, description: ed.description, priority: ed.priority, assignee_id: ed.assignee_id, reviewer_id: ed.reviewer_id, collaborators: ed.collaborators, proof_required: ed.proof_required })))}
      </>
    ),
    submit: (
      <>
        <p className={`rounded-lg px-3 py-2 text-xs ${proofRequired && !hasDeliverable ? "bg-amber-500/10 text-amber-200" : "bg-white/5 text-white/55"}`}>{proofRequired ? (hasDeliverable ? "Work proof is attached. You can add more below." : "Work proof is required for this task: add a link or upload a file.") : "Work proof is optional for this task. A link or file is welcome but not needed."}</p>
        <Field label="Link to the finished work"><input value={b} onChange={(e) => setB(e.target.value)} inputMode="url" placeholder="https://docs.google.com/…" className="input" /></Field>
        {filePicker}
        <Field label="Label"><input value={a} onChange={(e) => setA(e.target.value)} placeholder="e.g. YouTube Content Calendar (Sheet)" className="input" /></Field>
        <Field label="Completion note (optional)"><textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="input" placeholder="What was done, anything the reviewer should know" /></Field>
        {late && <Field label="Why is this late? *"><textarea value={c} onChange={(e) => setC(e.target.value)} rows={2} className="input" placeholder="Mandatory delay explanation" /></Field>}
        {confirm("Submit for review", () => go(async () => { const r = await A.submitFormAction(fd({ label: a, link: b, delay: c, note })); if (!r?.error) { setNote(""); clearFile(); } return r; }))}
      </>
    ),
    proof: (
      <>
        <Field label="Link"><input value={b} onChange={(e) => setB(e.target.value)} inputMode="url" placeholder="https://drive.google.com/…" className="input" /></Field>
        {filePicker}
        <Field label="Label"><input value={a} onChange={(e) => setA(e.target.value)} placeholder="e.g. Final edit v2" className="input" /></Field>
        {confirm("Attach proof", () => go(async () => { const r = await A.proofFormAction(fd({ label: a, link: b })); if (!r?.error) clearFile(); return r; }))}
      </>
    ),
    update: (<><Field label="Progress update"><textarea value={a} onChange={(e) => setA(e.target.value)} rows={3} className="input" placeholder="What changed since the last update?" /></Field>{confirm("Post update", () => go(() => A.updateAction(id, a)))}</>),
    doc: (<><Field label="Link"><input value={b} onChange={(e) => setB(e.target.value)} inputMode="url" placeholder="https://…" className="input" /></Field><Field label="Label"><input value={a} onChange={(e) => setA(e.target.value)} className="input" /></Field>{confirm("Add document", () => go(() => A.documentAction(id, a, b)))}</>),
    blocker: (<><Field label="What is blocking you? *"><textarea value={a} onChange={(e) => setA(e.target.value)} rows={3} className="input" placeholder="Dependency, approval, missing input…" /></Field>{confirm("Report blocker", () => go(() => A.blockerAction(id, a)))}</>),
    extension: (<><Field label="New date you need (IST) *"><input type="datetime-local" value={b} onChange={(e) => setB(e.target.value)} className="input" /></Field><Field label="Reason *"><textarea value={a} onChange={(e) => setA(e.target.value)} rows={2} className="input" /></Field><p className="text-[11px] text-white/40">The original deadline stays on record. The CEO's Office approves or rejects.</p>{confirm("Request extension", () => go(() => A.extensionAction(id, b, a)))}</>),
    approve: (<><Field label="Note (optional)"><textarea value={a} onChange={(e) => setA(e.target.value)} rows={2} className="input" placeholder="Feedback for the record" /></Field>{confirm("Approve & close", () => go(() => A.approveAction(id, a)))}</>),
    changes: (<><Field label="What needs to change? *"><textarea value={a} onChange={(e) => setA(e.target.value)} rows={3} className="input" /></Field>{confirm(status === "approved" ? "Reopen task" : "Request changes", () => go(() => A.changesAction(id, a)))}</>),
    deadline: (<><Field label="New deadline (IST) *"><input type="datetime-local" value={b} onChange={(e) => setB(e.target.value)} className="input" /></Field><Field label="Reason *"><input value={a} onChange={(e) => setA(e.target.value)} className="input" /></Field>{confirm("Change deadline", () => go(() => A.deadlineAction(id, b, a)))}</>),
    hold: (<><Field label="Note"><input value={a} onChange={(e) => setA(e.target.value)} className="input" /></Field>{confirm(status === "on_hold" ? "Resume task" : "Put on hold", () => go(() => A.holdAction(id, status !== "on_hold", a)))}</>),
    cancel: (<><Field label="Reason for cancelling *"><input value={a} onChange={(e) => setA(e.target.value)} className="input" /></Field><p className="text-[11px] text-white/40">Tasks are never deleted. Cancelled tasks stay in the history.</p>{confirm("Cancel task", () => go(() => A.cancelAction(id, a)), "danger")}</>),
    reject: (<><Field label="Note to the assignee"><input value={a} onChange={(e) => setA(e.target.value)} className="input" /></Field>{confirm("Reject request", () => go(() => A.decideExtensionAction(id, pending!.id, false, a)), "danger")}</>),
  };

  const buttons: ReactNode[] = [];
  if (can.owner && status === "assigned") buttons.push(<Btn key="ack" icon={Hand} primary onClick={() => go(() => A.acknowledgeAction(id))}>Acknowledge task</Btn>);
  if (can.owner && ["acknowledged", "changes_requested", "on_hold"].includes(status)) buttons.push(<Btn key="start" icon={Play} primary={status !== "on_hold"} onClick={() => go(() => A.startAction(id))}>{status === "changes_requested" ? "Start rework" : "Start working"}</Btn>);
  if (can.owner && status === "blocked") buttons.push(<Btn key="unblock" icon={Play} primary onClick={() => go(() => A.startAction(id))}>Blocker resolved: resume</Btn>);
  if (can.owner && working) buttons.push(<Btn key="submit" p="submit" icon={Send} primary={status === "in_progress"}>Submit for review</Btn>);
  if (can.approve && status === "submitted") {
    buttons.push(<Btn key="approve" p="approve" icon={ThumbsUp} primary>Approve & close</Btn>);
    buttons.push(<Btn key="changes" p="changes" icon={RotateCcw}>Request changes</Btn>);
  }
  if (can.approve && status === "approved") buttons.push(<Btn key="reopen" p="changes" icon={RotateCcw}>Reopen task</Btn>);
  if ((can.owner || can.collab || can.approve) && !closed) buttons.push(<Btn key="update" p="update" icon={MessageSquare}>Post progress update</Btn>);
  if ((can.owner || can.collab) && !closed && status !== "submitted") buttons.push(<Btn key="proof" p="proof" icon={Paperclip}>Attach work proof</Btn>);
  if ((can.owner || can.collab) && !closed) buttons.push(<Btn key="doc" p="doc" icon={Link2}>Add reference link</Btn>);
  if (can.owner && working) buttons.push(<Btn key="blocker" p="blocker" icon={AlertOctagon}>Report blocker</Btn>);
  if (can.owner && !closed && status !== "submitted" && !pending) buttons.push(<Btn key="ext" p="extension" icon={CalendarClock}>Request extension</Btn>);
  if (edit) buttons.push(<Btn key="edit" p="edit" icon={Pencil}>Edit / reassign task</Btn>);
  if (can.deadline && !closed) buttons.push(<Btn key="deadline" p="deadline" icon={CalendarClock}>Change deadline</Btn>);
  if (can.hold && !closed && status !== "submitted") buttons.push(<Btn key="hold" p="hold" icon={Pause}>{status === "on_hold" ? "Resume task" : "Put on hold"}</Btn>);
  if (can.cancel && !closed) buttons.push(<Btn key="cancel" p="cancel" icon={XCircle} danger>Cancel task</Btn>);

  return (
    <aside className="glass space-y-2 p-4 lg:sticky lg:top-20">
      <h2 className="mb-1 font-semibold">Actions</h2>
      {pending && (
        <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-sm">
          <p className="text-amber-100"><b>{pending.by}</b> requested an extension to <b>{pending.to}</b>.</p>
          <p className="mt-1 text-xs text-amber-200/80">{pending.reason}</p>
          {can.decide && (
            <div className="mt-2 flex gap-2">
              <button disabled={busy} onClick={() => go(() => A.decideExtensionAction(id, pending.id, true, ""))} className="btn-primary flex-1 py-2"><CheckCircle2 size={15} /> Approve</button>
              <button disabled={busy} onClick={() => open("reject")} className="btn-ghost flex-1 py-2">Reject</button>
            </div>
          )}
        </div>
      )}
      {buttons.length ? buttons : <p className="text-sm text-white/45">{closed ? "This task is closed." : status === "submitted" ? "Waiting for the reviewer's decision." : "You can view this task. Updates come from the owner and reviewer."}</p>}
      {panel && <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">{form[panel]}</div>}
      {msg?.error && <p role="alert" className="text-sm text-rose-300">{msg.error}</p>}
      {msg?.ok && <p role="status" className="text-sm text-emerald-300">{msg.ok}</p>}
    </aside>
  );
}
