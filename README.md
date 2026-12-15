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
- **Design:** dark interface with a live 3D task board that responds to the mouse, 3D tilt cards, scroll animations and animated charts.

Built with Next.js 15 (App Router) · TypeScript · Tailwind CSS · Framer Motion (CSS 3D) · Recharts · Supabase (Postgres, Auth, Storage).

---

## How it works, from zero

### Who can do what
| Access level | Who | Can |
|---|---|---|
| **Admin** | CEO, directors | Everything: see all work, assign to anyone, **add, edit, deactivate and delete people**, reset passwords |
| **Manager** | Department heads | Assign and track work for the people who report to them (directly or indirectly), review quality |
| **Employee** | Everyone else | See their own tasks, update status, attach proof, change their own password |

### First day (one time)
1. Connect the database (section 3a) and open the app. Because nobody exists yet, it shows **First-time setup**.
2. Create the admin (the CEO): name, email, **username** and **password**, all chosen by you. That screen never appears again.
3. Go to **Team → Add person** for each person. Fill in:
   - name, title, department
   - who they report to
   - access level
   - email, username and password (or click **Generate**)
   - WhatsApp number
4. Share each person's username and password with them privately. They sign in with their **username or email**, and can change their password under **My account**.

### Every day
- **Leaders** click **Assign work**, choose a title, details, deadline, priority and one or more people. Each person gets an alert at once.
- **Employees** open the task, click **Start working**, attach proof (a link, photo or video) and click **Mark as completed**. The assigner is told.
- **The assigner** reviews the proof and **rates it 1–5** or **sends it back for rework**.
- **The automatic messages** go out on schedule (see section 3e). No one has to chase anyone.

### Managing people (admins)
- **Add:** go to Team → Add person.
- **Edit details or change access level:** go to Team and click the pencil on a person's card.
- **Forgot password:** open the person (pencil) and type a new password in "Set a new password". It works immediately. There is no email reset, because the admin controls passwords.
- **Someone left:** open the person and untick **Active**. They can no longer sign in, but their past work stays in the reports. You can tick Active again to restore them.
- **Added by mistake:** open the person and choose **Delete permanently**. This only works if they have no tasks; otherwise deactivate them.
- **Safety rules:** you can't delete or remove admin access from yourself, and the last admin can't be deleted.

## 1. Run it on your PC (Windows, Mac or Linux)

You need **Node.js 20 or newer** (https://nodejs.org, LTS version) and **Git**.

```bash
git clone https://github.com/sagarkerhalkar/WorkPulse.git
cd WorkPulse
npm install
npm run dev
```

**Busy ports are handled automatically.** The app starts on port 3000, and if 3000 is in use it tries 3001, 3002 and so on until it finds a free one. The terminal shows the address to open:

```
  WorkPulse -> http://localhost:3002  (dev mode)
```

To start the search from a different port:
- Windows PowerShell: `$env:PORT=4500; npm run dev`
- Mac/Linux: `PORT=4500 npm run dev`

To check which program is using a port on Windows: `netstat -ano | findstr :3000`, then look up the PID in Task Manager.

Without a database, the app runs in **demo mode** with sample people and tasks. On the sign-in page you can choose any person (CEO, manager or employee) to see the app from their side.

For a faster production run on your PC: `npm run build`, then `npm run start`.

## 2. Put it online with Cloudflare

There are two ways. **Option B is the proper, permanent one.**

### Option A: Quick public link from your PC (Cloudflare Tunnel)
Good for a demo to the CEO today. The PC has to stay on.

1. Install `cloudflared`: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/ (on Windows: `winget install --id Cloudflare.cloudflared`).
2. Run `npm run build`, then `npm run share`.
3. The terminal prints a public link like `https://random-words.trycloudflare.com`. Anyone can open it, and no router ports need to be opened.

To use your own domain (for example `work.yourdomain.com`), create a **named tunnel** in Cloudflare Zero Trust → Networks → Tunnels, and point it at `http://localhost:<port>`.

### Option B: Host it on Cloudflare Workers (recommended, always on)
The app runs on Cloudflare's global network, so your PC doesn't need to be on. The automatic messages run on Cloudflare **Cron Triggers**, already set up in `wrangler.jsonc` and `worker.ts`. It uses the free Workers plan to start.

**The easiest route is to deploy straight from GitHub:**
1. In the Cloudflare dashboard, go to **Workers & Pages → Create → Import a repository** and pick `sagarkerhalkar/WorkPulse`.
2. Set the build command to `npx opennextjs-cloudflare build` and the deploy command to `npx opennextjs-cloudflare deploy`.
3. Under **Settings → Variables and Secrets**, add every value from `.env.example`. Variables that start with `NEXT_PUBLIC_` must also be added as **build** variables. Keys and tokens should be marked as **Secret**.
4. Under **Settings → Domains & Routes**, add your custom domain, for example `work.yourdomain.com`.

From then on, every push to GitHub deploys automatically.

**Or deploy from your own computer** (on Windows, use WSL, because the build tool works best on Linux/Mac):
```bash
npx wrangler login
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY   # repeat for each secret
npm run cf:deploy
```

## 3. Connect the real services

### a) Database (Supabase, free tier is fine)
1. Create a project at https://supabase.com.
2. In **SQL Editor**, run `supabase/schema.sql`.
3. Open the app. It shows **First-time setup**, where you create the admin. After that, add everyone else from **Team → Add person** (no SQL needed).
4. Put the project URL, anon key and service-role key in `.env.local` (copy `.env.example`), and in Cloudflare's variables.

### b) Email
Create a key at https://resend.com, verify your sending domain (you can do this from Cloudflare DNS in a few clicks), then set `RESEND_API_KEY` and `EMAIL_FROM`.

### c) Telegram
1. In Telegram, talk to **@BotFather**, send `/newbot` and copy the token into `TELEGRAM_BOT_TOKEN`.
2. After you deploy, register the webhook once by opening this in a browser:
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

### e) Automatic message schedule

| Job | Time (IST) | Endpoint |
|---|---|---|
| Morning list for each person | 9:00 AM Mon–Sat | `/api/cron/daily-summary` |
| Evening digest for leaders | 7:00 PM Mon–Sat | `/api/cron/daily-digest` |
| Overdue alerts | Every hour | `/api/cron/overdue` |
| Weekly report | Monday 9:05 AM | `/api/cron/weekly` |

- **On Cloudflare Workers**, these run by themselves.
- **With the PC + tunnel option**, use a free scheduler such as cron-job.org to call each endpoint with the header `Authorization: Bearer <CRON_SECRET>`.
- **On Vercel**, `vercel.json` handles it.

---

## Project structure

```
src/
  app/
    page.tsx                 Landing page (3D live task board, animations)
    login/                   Sign-in (demo picker or Supabase email/password)
    (app)/dashboard          KPIs, trends, overdue, top performers
    (app)/tasks              List with filters, assign form, task detail (timeline, proof, review)
    (app)/team               People cards with 90-day performance
    (app)/analytics          Daily → yearly, by person and department
    (app)/notifications      Channel status, schedule, delivery log
    api/cron/[job]           Scheduled jobs
    api/telegram             Telegram bot webhook
  components/                WorkflowStage (3D board), Landing, Charts, TaskTable, UI kit
  lib/
    repo.ts                  All data access (Supabase or demo)
    notify.ts                Email / WhatsApp / Telegram delivery and logging
    jobs.ts                  Message templates and scheduled jobs
    stats.ts                 Analytics calculations
supabase/schema.sql          Tables, indexes, security, storage bucket
scripts/run.mjs              Starts the app on a free port; `npm run share` adds a Cloudflare Tunnel
worker.ts, wrangler.jsonc    Cloudflare Workers entry point and Cron Triggers
```

Landing-page photos come from Unsplash (free licence). To use your own, replace the URLs in `src/lib/config.ts`.
