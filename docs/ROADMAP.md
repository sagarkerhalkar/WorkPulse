# Plan and roadmap

Source: *Next Toppers Command Centre: Concept proposal and functional requirements* (CEO's Office, 16 Dec 2026).

## Goal
Every decision from a core team meeting becomes an **actionable, time-bound, traceable task** with **one accountable owner** and full visibility for the CEO's Office. No manual follow-ups.

## Status against the proposal

| Proposal section | What it asks for | Status |
|---|---|---|
| §01 Hierarchy & access | Super Admin, Core Team, Dept Head, Team Lead, Assignee; IT tech admin without approval rights | ✅ Built |
| §02 Dashboard | Overview, task register, task detail, preview-as switcher | ✅ Built (preview-as in demo mode) |
| §03 Task fields | ID, collaborators, department, meeting, dates, priority, subtasks, documents, dependencies, progress, deliverables, reviewer, timestamps, history | ✅ Built |
| §04 Lifecycle | Acknowledge → in progress → submit → review → approve / changes; blocked, on hold, cancelled; auto-overdue | ✅ Built |
| §05 Notifications & escalation | 13 triggers on WhatsApp, email and dashboard | ✅ Built. Needs API keys and approved WhatsApp templates. |
| §06 Monday report | Personal report and an organisation report for the CEO's Office | ✅ Built |
| §07 Minutes of Meeting | Meeting records, action items, previous-meeting review | ✅ Built |
| §08 CEO dashboard | Department and individual completion, on-time rate, delays, approvals, stagnant tasks, extensions, meeting completion, trends | ✅ Built |
| §09 Member dashboard | My tasks, acknowledgements, calendar, history, blockers, extensions | ✅ Built |
| §10 Safeguards | Mandatory acknowledgement and deliverables, restricted deadlines, extension approval, original deadline kept, delay reasons, append-only log, reopening, no deletion | ✅ Built |
| §11 Technical | Responsive web app, role checks on the server, PostgreSQL, Next.js, official WhatsApp API, scheduled jobs, CSV/PDF reports, search, IST, PWA | ✅ Built. Google Workspace sign-in is planned for v1.1. |
| §12 Roadmap | Phases 1–4 | Phases 1–3 done; phase 4 (pilot) is next |

## Rollout plan

```mermaid
gantt
  dateFormat YYYY-MM-DD
  title Command Centre rollout (indicative)
  axisFormat %d %b
  section Done
  Core task management (phase 1)        :done, p1, 2026-12-15, 2d
  Communication automation (phase 2)    :done, p2, after p1, 1d
  Executive intelligence (phase 3)      :done, p3, after p2, 1d
  section Go-live setup
  Supabase project + first Super Admin  :a1, 2026-12-17, 1d
  Cloudflare deploy + custom domain     :a2, after a1, 1d
  Resend domain + email test            :a3, after a1, 1d
  WhatsApp Business + template approval :crit, a4, 2026-12-17, 7d
  section Pilot (phase 4)
  Pilot with core team                  :b1, 2026-12-21, 7d
  Fix feedback, tune escalation policy  :b2, after b1, 4d
  section Rollout
  Department heads and TLs              :c1, after b2, 5d
  All task assignees                    :c2, after c1, 5d
```

### Week by week
1. **Setup (1–2 days, IT):**
   * Create the Supabase project and run `supabase/schema.sql`.
   * Deploy to Cloudflare and point `work.nexttoppers.eu.org` (or any domain) at it.
   * The CEO creates the first Super Admin on the setup screen.
2. **WhatsApp (start on day 1, because Meta approval takes days):**
   * Set up a WhatsApp Business account and verify the business.
   * Submit the templates listed in the README.
   * Collect opt-in from each team member.
3. **Pilot (1 week):**
   * The CEO's Office and the core team only.
   * Every task from the next core team meeting is entered as an action item.
4. **Tune:** the CEO and CEO's Office confirm the escalation defaults (24h / 48h / +3d / +7d) and the approval flow.
5. **Rollout:** add department heads and TLs, then everyone else. Turn on the Monday report for all.

## Policy to approve alongside the platform (proposal §15)
* Every official assignment is recorded on the platform.
* Every assignment has one accountable owner and a deadline.
* Progress updates are mandatory.
* Deadline extensions need approval.
* Overdue tasks are reviewed in core team meetings.
* Work is closed only after the reviewer approves it.

## Next versions (backlog)
| Version | Item |
|---|---|
| v1.1 | Google Workspace sign-in (company accounts), with username/password kept as a fallback |
| v1.1 | Upload files straight to Google Drive from the task screen |
| v1.2 | Native Excel (.xlsx) export and scheduled PDF reports by email |
| v1.2 | Turn escalation timing on/off and adjust it from the settings screen |
| v1.3 | Recurring tasks (for example, "monthly category review") |
| v1.3 | Offline-friendly PWA with push notifications |

## Responsibilities
| Who | Owns |
|---|---|
| CEO's Office | Escalation policy, the approval flow, data entry from meetings, the pilot |
| IT Head (tech admin) | Supabase, Cloudflare, secrets, user accounts, backups |
| Core team | Acknowledging and updating their tasks, reviewing their team's work |
