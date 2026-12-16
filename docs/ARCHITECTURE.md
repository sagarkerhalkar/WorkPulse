# Architecture and flows

Next Toppers Command Centre: the task management and accountability system for the CEO's Office.
GitHub draws every diagram in this file automatically.

## 1. App architecture

```mermaid
flowchart LR
  subgraph Users["People (phone · tablet · laptop · any browser)"]
    CEO["CEO & CEO's Office<br/>Super Admin"]
    LEAD["Core Team · Heads · TLs"]
    MEM["Task assignees"]
    IT["IT Head<br/>tech admin"]
  end

  subgraph Edge["Cloudflare Workers (global edge, IST schedules)"]
    APP["Next.js app<br/>pages + server actions"]
    MW["Middleware<br/>sign-in check"]
    CRON["Cron Triggers<br/>hourly escalations · Monday report"]
  end

  subgraph Core["Server logic (src/lib)"]
    PERM["permissions.ts<br/>role rules"]
    TASKS["tasks.ts<br/>lifecycle + audit log"]
    JOBS["jobs.ts<br/>escalation engine"]
    NOTIFY["notify.ts<br/>in-app · email · WhatsApp · Telegram"]
    STORE["store.ts<br/>one data API"]
  end

  DB[("Supabase Postgres<br/>tasks · subtasks · activity<br/>meetings · people · logs")]
  AUTH["Supabase Auth<br/>username/email + password"]
  MAIL["Resend<br/>email"]
  WA["WhatsApp Business<br/>Platform API"]
  TG["Telegram Bot"]

  Users -->|HTTPS| MW --> APP
  APP --> PERM --> TASKS --> STORE --> DB
  APP --> AUTH
  CRON --> JOBS --> STORE
  TASKS --> NOTIFY
  JOBS --> NOTIFY
  NOTIFY --> MAIL & WA & TG
  NOTIFY --> DB
```

*Demo mode:* when no database is connected, `store.ts` uses in-memory sample data, so the app runs anywhere with zero setup.

## 2. Task lifecycle (proposal §04)

```mermaid
stateDiagram-v2
  [*] --> Assigned: CEO's Office / lead assigns<br/>(WhatsApp + email + dashboard)
  Assigned --> Acknowledged: assignee confirms
  Assigned --> InProgress: starts / ticks a milestone
  Acknowledged --> InProgress
  InProgress --> Blocked: reports blocker<br/>(reviewer + CEO's Office alerted)
  Blocked --> InProgress: blocker resolved
  InProgress --> OnHold: assigner / CEO's Office
  OnHold --> InProgress
  InProgress --> UnderReview: submit with deliverable link<br/>(delay reason if late)
  UnderReview --> Approved: reviewer approves & closes
  UnderReview --> ChangesRequested: reviewer sends back
  ChangesRequested --> InProgress: rework
  Approved --> ChangesRequested: reopened
  Assigned --> Cancelled
  InProgress --> Cancelled
  Approved --> [*]
  Cancelled --> [*]

  note right of InProgress
    Overdue is calculated from the deadline,
    never chosen by the assignee.
  end note
```

## 3. Escalation timeline (proposal §05)

```mermaid
flowchart LR
  A["Task assigned"] -->|"24h, no acknowledgement"| B["WhatsApp nudge<br/>assignee"]
  A --> C["48h before deadline<br/>WhatsApp + email"]
  C --> D["24h before deadline<br/>WhatsApp"]
  D --> E["Deadline missed<br/>assignee + CEO's Office"]
  E -->|"+3 days"| F["Escalation alert<br/>assignee + CEO's Office"]
  F -->|"+7 days"| G["Escalation report<br/>CEO + CEO's Office"]
  A -.->|"no update for 3 days"| H["Progress reminder<br/>assignee"]
```

The hourly job (`/api/cron/escalations`) checks every open task. Each reminder is sent **once per task per deadline** (dedupe key), and a new deadline re-arms them. The **Monday 9:00 AM IST** job sends each person a personal report and the CEO's Office an organisation report.

## 4. Who can do what (proposal §01, §10)

| Capability | Super Admin | Core / Head / Lead | Assignee | Tech admin flag |
|---|:-:|:-:|:-:|:-:|
| See every task | ✅ | own line | own | — |
| Assign tasks | anyone | their reporting line | — | — |
| Approve / request changes | ✅ | when they are the reviewer | — | — |
| Change deadlines | ✅ | — | request only | — |
| Decide extension requests | ✅ | — | — | — |
| Manage people | ✅ | — | — | ✅ (can't grant Super Admin) |
| Delete tasks | never (cancel instead) | never | never | never |

The server enforces all of these rules, not just the screens. Activity entries are **append-only**: a database trigger blocks edits and deletes.

## 5. Data model

```mermaid
erDiagram
  EMPLOYEES ||--o{ TASKS : "owns (assignee_id)"
  EMPLOYEES ||--o{ TASKS : "assigns / reviews"
  MEETINGS ||--o{ TASKS : "action items"
  TASKS ||--o{ SUBTASKS : milestones
  TASKS ||--o{ ACTIVITY : "immutable log"
  TASKS ||--o{ EXTENSION_REQUESTS : requests
  EMPLOYEES ||--o{ NOTIFICATION_LOG : receives
  EMPLOYEES {
    uuid id PK
    text name
    role_t role
    bool tech_admin
    uuid manager_id FK
    text whatsapp
  }
  TASKS {
    uuid id PK
    text code "NT-2026-001"
    uuid assignee_id FK
    uuid reviewer_id FK
    uuid meeting_id FK
    status_t status
    timestamptz deadline
    timestamptz original_deadline
    int extension_count
    jsonb deliverables
  }
  SUBTASKS {
    uuid task_id FK
    text title
    timestamptz deadline
    bool done
  }
  ACTIVITY {
    uuid task_id FK
    uuid actor_id FK
    text action
    timestamptz at
  }
  MEETINGS {
    uuid id PK
    text title
    timestamptz held_at
    uuid chair_id FK
  }
```

## 6. CI/CD pipeline

```mermaid
flowchart LR
  DEV["Push / pull request<br/>to GitHub"] --> CI["CI: type-check + build"]
  CI --> E2E["E2E tests in parallel<br/>Chrome · Firefox · Safari<br/>iPad · Android · iPhone"]
  E2E -->|all green on main| CD["Deploy workflow<br/>OpenNext build"]
  CD --> CF["Cloudflare Workers<br/>work.nexttoppers.eu.org"]
  CF --> SMOKE["Smoke test /login"]
  DEP["Dependabot<br/>weekly updates"] --> DEV
```

* `.github/workflows/ci.yml`: runs on every push and pull request.
* `.github/workflows/deploy.yml`: runs only after CI passes on `main`. It's skipped until the Cloudflare secrets are added.

## 7. Device & browser support

* **One responsive layout:**
  * phones get a bottom tab bar and a slide-up menu
  * tablets get two-column layouts
  * laptops get the full sidebar
* **No long pages.** Dashboards, tasks, meetings and reports use tabs and pages of results. Every main screen is about one laptop screen tall.
* **Browsers tested automatically:** Chrome/Edge (Chromium), Firefox, Safari (WebKit), iPad, Android and iPhone. The build targets Chrome/Edge/Firefox (last 2 versions), Safari/iOS 15+ and Samsung Internet 18+.
* **Installable app (PWA):** it can be added to the home screen (manifest + icons). It respects reduced-motion settings, and the print stylesheet gives clean PDF reports.
* **Times:** always shown in IST, whatever the device's time zone.
