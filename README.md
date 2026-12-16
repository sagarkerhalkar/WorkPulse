# Next Toppers Command Centre

Task management and accountability system for the CEO's Office. Every decision from a core team meeting becomes an **actionable, time-bound, traceable task** with **one accountable owner**. Reminders and escalations go out automatically on WhatsApp, email and the dashboard.

[![CI](https://github.com/sagarkerhalkar/WorkPulse/actions/workflows/ci.yml/badge.svg)](https://github.com/sagarkerhalkar/WorkPulse/actions/workflows/ci.yml)

* **[Plan and roadmap](docs/ROADMAP.md):** status against the proposal, rollout plan, backlog
* **[Architecture and flows](docs/ARCHITECTURE.md):** app diagram, task lifecycle, escalation timeline, permissions, data model, CI/CD

Built with Next.js 15 · TypeScript · Tailwind · Framer Motion · Supabase (Postgres + Auth) · Cloudflare Workers · Playwright

---

## What it does

| Area | Highlights |
|---|---|
| **Roles** | Super Admin (CEO, CEO's Office) · Core Team · Department Head · Team Lead · Task Assignee, plus a *tech admin* flag for the IT Head (manages people and the platform, with no approval rights) |
| **Tasks** | Auto ID `NT-2026-001`, one owner, collaborators, reviewer, meeting reference, start date, deadline, priority, milestones with their own deadlines, document links, dependencies, deliverables, full activity history |
| **Lifecycle** | Assigned → **Acknowledged** → In progress → **Submitted for review** → Approved & closed / Changes requested. Also Blocked, On hold, Cancelled. **Overdue is calculated automatically.** |
| **Safeguards** | Mandatory acknowledgement · deliverable link required to submit · delay reason required when late · only the CEO's Office changes deadlines · extension requests need approval · original deadline always kept · append-only activity log · tasks can't be deleted · reopening |
| **Escalations** | 24h no acknowledgement · 48h and 24h before deadline · deadline missed · +3 days · +7 days to the CEO · no update for 3 days · submitted / approved / changes / deadline changed · Monday 9 AM report |
| **Meetings** | Minutes of Meeting with attendees, agenda, decisions, minutes link; action items become tasks; previous-meeting review shows who is behind |
| **Dashboards** | CEO executive overview (needs-attention tabs, department performance); member "My work"; calendar; reports with weekly to yearly trend, people, departments, meetings; CSV and PDF export |
| **Devices** | Phone, tablet and laptop layouts; no long pages; installable as an app; tested on Chrome, Firefox, Safari, iPad, Android and iPhone |

---

## 1. Run it on your PC (Windows, Mac or Linux)

You need **Node.js 20+** and **Git**.

```powershell
cd D:\
git clone https://github.com/sagarkerhalkar/WorkPulse.git
cd WorkPulse
npm install
npm run dev
```

The app finds a **free port** by itself (3000, 3001, 3002 …) and prints the address, for example `Command Centre -> http://localhost:3002`. To start the search from another port: `$env:PORT=4500; npm run dev` (PowerShell).

Without a database, the app runs in **demo mode** with sample data. You choose who to sign in as, and the **Preview as** menu at the top switches between roles, like the concept prototype does.

## Updating to the latest version (Windows)
Keep **one** folder (for example `D:\WorkPulse`). To update it, double-click **`update.bat`** in that folder. The script then:
1. stops the running app
2. repairs Git if Windows put `desktop.ini` files inside it
3. downloads the latest code into the same folder (your `.env.local` keys are kept)
4. deletes old duplicate copies (`D:\CommandCentre`, `D:\NTCommandCentre`)
5. starts the app

## Testing notifications
* In the app, go to **Inbox → Test notifications**.
  * **Send me a test** sends a message to yourself on every channel.
  * **Run reminder check now** runs the hourly escalation check straight away.
  * **Send Monday report now** sends the weekly report straight away.
* The **Delivery log** tab shows the result for each channel: *sent*, *skipped* (no API key yet) or *failed* (with the reason).
* **Telegram (free, the quickest to try):**
  1. In Telegram, open **@BotFather**, send `/newbot` and copy the token.
  2. Add `TELEGRAM_BOT_TOKEN=...` to `.env.local` and restart the app.
  3. Open your bot and press **Start**, then link it to your account. On a PC (localhost), Telegram can't reach the webhook, so set your chat ID by hand: get it from `https://api.telegram.org/bot<TOKEN>/getUpdates` and paste it into your profile.
* **Email (free tier):** create a key at resend.com and set `RESEND_API_KEY`. Until your domain is verified, use `EMAIL_FROM="Command Centre <onboarding@resend.dev>"`; in that mode Resend only delivers to your own sign-up email address.
* **WhatsApp:** in the Meta developer console, add the WhatsApp product. It gives you a free **test number** that can message up to 5 verified phone numbers using the `hello_world` template. Set `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`.

## Google Calendar sync
* **Automatic, for everyone (needs the live site, not localhost):** in **Calendar → Sync with Google Calendar**, each person copies their personal feed link and adds it in Google Calendar under *Other calendars → + → From URL*. Their task deadlines and meetings then appear and stay updated automatically. Google refreshes the feed every few hours.
* **Instant, with invites and Meet links (one-time IT setup):** create a Google Cloud service account, enable the Google Calendar API, and give it domain-wide delegation in Google Workspace Admin (scope `https://www.googleapis.com/auth/calendar`). Then set `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY` and `GOOGLE_IMPERSONATE_EMAIL`. After that, every meeting is created in Google Calendar straight away with a Meet link, attendees get invites, and task deadlines are added as events.

## 2. Go live

### a) Database: Supabase (free tier is fine)
1. Create a project at https://supabase.com.
2. In **SQL Editor**, paste and run `supabase/schema.sql`.
3. Copy the URL, the `anon` key and the `service_role` key into `.env.local` (copy `.env.example` first).
4. Open the app. The **first-time setup** screen creates the Super Admin with a username and password you choose. After that, add people from **Team → Add person**.

### b) Hosting: Cloudflare Workers (recommended)
**Choose one** of these two options, not both:

* **Option 1: Cloudflare Git integration.** Go to Workers & Pages → Create → Import a repository → `WorkPulse`. Set the build command to `npx opennextjs-cloudflare build` and the deploy command to `npx opennextjs-cloudflare deploy`. If you use this, delete `.github/workflows/deploy.yml`.
* **Option 2: GitHub Actions (already set up).** Add the secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in GitHub (Settings → Secrets and variables → Actions). After that, every change that passes CI on `main` deploys automatically.

For either option:
* Put runtime secrets in Cloudflare (Workers → Settings → Variables and Secrets): `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `TELEGRAM_BOT_TOKEN`.
* Values starting with `NEXT_PUBLIC_` are needed **at build time**.
* To add a custom domain, go to Workers → `workpulse` → Settings → Domains & Routes → `work.nexttoppers.eu.org`.
* The scheduled jobs run on Cloudflare Cron Triggers (see `wrangler.jsonc`): escalations every hour, and the Monday 9:00 AM IST report.

For a quick demo from a PC, install `cloudflared`, then run `npm run build` and `npm run share`. You get a temporary public `trycloudflare.com` link.

### c) Email
Create an API key at https://resend.com and verify your sending domain (this takes a few clicks if the domain is on Cloudflare DNS). Then set `RESEND_API_KEY` and `EMAIL_FROM`.

### d) WhatsApp (official Business Platform API only)
Get a WhatsApp Business account from Meta, or from a provider such as AiSensy, Interakt or Wati. Set `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`, and collect each person's **opt-in**.

Messages the business starts need **Meta-approved templates**. The body variables must be in this order:

| Template | Variables |
|---|---|
| `task_assigned` | first name, task, assigned by, priority, deadline, subtasks |
| `ack_reminder` | first name, task, deadline |
| `deadline_48h` / `deadline_24h` | first name, task, deadline |
| `deadline_missed` | task, owner, deadline |
| `overdue_escalation` | task, owner, days overdue |
| `changes_requested` | first name, task, reviewer |

### e) Telegram (optional, free)
1. Create a bot with **@BotFather** and set `TELEGRAM_BOT_TOKEN`.
2. Register the webhook once by opening: `https://api.telegram.org/bot<TOKEN>/setWebhook?url=<APP_URL>/api/telegram&secret_token=<CRON_SECRET>`
3. Each person sends `/start their@email.com` to the bot to link their account.

---

## 3. Managing people
* **Add:** Team → **Add person**. Fill in the name, role, department, manager, email, username, password and WhatsApp number.
* **Forgot password:** open the person and type a new password. It works immediately.
* **Someone left:** untick **Active**. Their access is revoked and their history stays.
* **Added by mistake:** **Delete permanently**. This only works if they have no task history.
* **Rules:**
  * Only a Super Admin can grant Super Admin or tech-admin rights.
  * Nobody can remove their own access.
  * The last Super Admin can't be removed.

## 4. Quality checks (CI/CD)
* On every push or pull request, GitHub Actions type-checks and builds the app. It then runs the end-to-end tests on **Chrome, Firefox, Safari (WebKit), iPad, Android and iPhone**.
* On `main`, when CI passes, the app deploys to Cloudflare. A smoke test then checks the live site.
* To run the tests locally:

```bash
npm run build
npx playwright install
npm run test:e2e
```

## Project structure
```
src/lib/         types · permissions · store (DB or demo) · tasks (workflow) · jobs (escalations) · notify · stats · people
src/app/(app)/   dashboard · tasks · meetings · calendar · reports · team · notifications (inbox) · account
src/app/api/     cron/[job] · export (CSV) · telegram
supabase/        schema.sql (tables, append-only activity log, no-delete rule, RLS)
docs/            ROADMAP.md · ARCHITECTURE.md
tests/e2e/       Playwright tests (all browsers and devices)
.github/         ci.yml · deploy.yml · dependabot.yml
worker.ts        Cloudflare entry point + cron triggers
```

> **Privacy:** the demo data uses the team names and designations from the Command Centre proposal; the task figures are illustrative. The GitHub repository is currently **public**, so make it private (Settings → General → Danger Zone → Change visibility) and never commit `.env.local` or any keys.
