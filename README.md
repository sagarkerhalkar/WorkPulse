# WorkPulse: work tracking for Next Toppers leadership

WorkPulse lets the CEO, directors and department heads assign work to their teams and follow it until it's finished. The team gets automatic updates by **Email, WhatsApp and Telegram**.

**Features**

- **Assign work:** title, details, priority and deadline, for one person or several at once. The person is alerted right away.
- **Timeline:** every status change records *when* it happened, *from which status* and *who* made it (Not started → Working → Completed / Rework).
- **Proof of work:** a link, photo or video is required before a task can be marked complete.
- **Quality review:** the assigner rates the work 1–5 with feedback, or sends it back for rework.
- **Automatic messages:**
  - morning list for each person
  - hourly overdue alerts
  - evening digest for leaders
  - Monday weekly report by email
- **Analytics:** daily, weekly, monthly, quarterly, half-yearly and yearly views by employee and department.
- **Roles:**
  - **admin** (CEO/directors) sees everything
  - **manager** sees their own reporting line
  - **employee** sees only their own tasks
- **Design:** dark interface with an interactive 3D globe, 3D tilt cards, scroll animations and animated charts.

Built with Next.js 15 (App Router) · TypeScript · Tailwind CSS · Framer Motion · cobe (WebGL globe) · Recharts · Supabase (Postgres, Auth, Storage).

---

## 1. Run it locally (demo mode, about 2 minutes)

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without a database, the app runs in **demo mode** with sample people and tasks. On the sign-in page you can choose any person (CEO, manager or employee) to see the app from their side.

## 2. Go live

### a) Database (Supabase, free tier is fine)
1. Create a project at https://supabase.com.
2. In **SQL Editor**, run `supabase/schema.sql`.
3. In **Authentication → Users**, add each person (email + password). Then add a row for them in the `employees` table: name, role, department, manager, WhatsApp number in `+91…` format. The bottom of `schema.sql` has an example for the first admin.
4. Copy the project URL, anon key and service-role key into `.env.local` (see `.env.example`).

### b) Email
Create a key at https://resend.com, verify your sending domain, then set `RESEND_API_KEY` and `EMAIL_FROM`.

### c) Telegram
1. In Telegram, talk to **@BotFather**, send `/newbot` and copy the token into `TELEGRAM_BOT_TOKEN`.
2. After you deploy, register the webhook once:
   `https://api.telegram.org/bot<TOKEN>/setWebhook?url=<APP_URL>/api/telegram&secret_token=<CRON_SECRET>`
3. Each employee opens the bot and sends `/start their@email.com`. From then on, their alerts arrive in Telegram.

### d) WhatsApp
Use the **WhatsApp Business Cloud API** (Meta) directly or through an Indian provider (AiSensy, Interakt, Wati).
- Set `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`.
- Messages that the business starts need **templates approved by Meta**. Create these templates, with body variables in this order:

| Template | Variables |
|---|---|
| `task_assigned` | first name, assigner, task, deadline |
| `task_completed` | person, task |
| `task_rework` | reviewer, task |
| `daily_summary` | first name, pending count, overdue count |
| `daily_digest` | first name, done today, pending, overdue |
| `overdue_alert` | task, owner, deadline |

### e) Deploy (Vercel)
1. Import the GitHub repo at https://vercel.com/new.
2. Add every variable from `.env.example`.
3. Set `CRON_SECRET` to a long random string. Vercel sends it automatically when it calls the scheduled jobs.

`vercel.json` already sets up the schedules. Times are in UTC; the IST times are below.

| Job | Time (IST) | Endpoint |
|---|---|---|
| Morning list for each person | 9:00 AM Mon–Sat | `/api/cron/daily-summary` |
| Evening digest for leaders | 7:00 PM Mon–Sat | `/api/cron/daily-digest` |
| Overdue alerts | Every hour | `/api/cron/overdue` |
| Weekly report | Monday 9:00 AM | `/api/cron/weekly` |

> The Vercel Hobby plan only runs a scheduled job once a day. For hourly overdue alerts, use Vercel Pro, or a free external scheduler such as cron-job.org that calls the endpoint with the header `Authorization: Bearer <CRON_SECRET>`.

---

## Project structure

```
src/
  app/
    page.tsx                 Landing page (3D globe, animations)
    login/                   Sign-in (demo picker or Supabase email/password)
    (app)/dashboard          KPIs, trends, overdue, top performers
    (app)/tasks              List with filters, assign form, task detail (timeline, proof, review)
    (app)/team               People cards with 90-day performance
    (app)/analytics          Daily → yearly, by person and department
    (app)/notifications      Channel status, schedule, delivery log
    api/cron/[job]           Scheduled jobs
    api/telegram             Telegram bot webhook
  components/                Globe, Landing, Charts, TaskTable, UI kit
  lib/
    repo.ts                  All data access (Supabase or demo)
    notify.ts                Email / WhatsApp / Telegram delivery and logging
    jobs.ts                  Message templates and scheduled jobs
    stats.ts                 Analytics calculations
supabase/schema.sql          Tables, indexes, security, storage bucket
```

Landing-page photos come from Unsplash (free licence). To use your own, replace the URLs in `src/lib/config.ts`.
