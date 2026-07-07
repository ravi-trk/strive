# STRIVE

Ravi's personal goal-tracking system. **Remove decisions, don't add discipline.**

- **Scoreboard** — 10 life areas scored 1–10, re-scored monthly, with trends and flags.
- **Quests** — two quarterly checklists (Work, Life) with progress bars.
- **Habits** — one-tap logging for Swim (weekends), Reading and Planning hour (daily), with streaks.
- **Money** — milestones, a monthly checklist that resets itself, and Stock Day (first Saturday) awareness.
- **Email nudges** — reminders at the right IST moments, each with one-tap "done" links that work straight from Gmail, no login.

Everything runs on free tiers. Everything is private — anyone else opening the URL sees only a PIN screen.

> **Scores are data, not judgment.**

---

## Part 1 — What you'll create (all free)

| Account | What it does for STRIVE | Cost |
|---|---|---|
| **GitHub** (you have this) | Stores the code and acts as the alarm clock that triggers emails | Free. ⚠️ Private repos get 2,000 free "Actions minutes"/month; STRIVE uses well under 700. If you never add other workflows, you'll never notice. |
| **Vercel** | Hosts the app on the internet | Free "Hobby" plan, no card needed. ⚠️ Fine for personal use forever; only commercial/high-traffic use would ever require paying. |
| **Turso** | The database (your scores, habits, history) | Free plan, no card needed. Limits are thousands of times bigger than STRIVE will ever use. |
| **Resend** | Sends the emails | Free plan: 100 emails/day, 3,000/month. STRIVE sends at most ~4/day. ⚠️ On the free plan, Resend only delivers to **the email address you sign up with** — so sign up with **travikumar133@gmail.com**. That's exactly what we want. |

Nothing above asks for a credit card. If any of them ever changes its free plan, the app keeps your data — you can export everything as one JSON file at any time (Settings → Export).

---

## Part 2 — Deployment, step by step

You never need a terminal. Everything is clicking around websites and copy-pasting.
Do the steps in order; each one takes 2–5 minutes.

### Step 1 — Create the database (Turso)

1. Go to **turso.tech** and click **Sign up**. Choose **Continue with GitHub** (one less password).
2. You land on a dashboard. Click **Create Database** (big button, usually top right).
3. Name it `strive`, leave everything else as suggested, click **Create**.
4. Open the database's page. You need two things from here:
   - **Database URL** — looks like `libsql://strive-yourname.turso.io`. There's a copy icon next to it.
   - **Token** — look for a button like **Create Token** / **Generate Token** (in the database's "Connect" or settings area). Choose no expiry if asked. It's a very long string of letters; copy it somewhere temporary (a note on your phone is fine, you'll paste it in Step 3 and can delete it after).

### Step 2 — Set up email (Resend)

1. Go to **resend.com** and sign up **with travikumar133@gmail.com** (this matters — free Resend only delivers to your own signup address).
2. Verify the email they send you.
3. In the left menu, click **API Keys** → **Create API Key**. Name it `strive`, permission "Sending access" is enough. Copy the key (starts with `re_`). **It's shown only once** — copy it now.

### Step 3 — Put the app on the internet (Vercel)

1. Go to **vercel.com** and click **Sign Up** → **Continue with GitHub**. Authorize it.
2. Click **Add New… → Project**. You'll see a list of your GitHub repositories. Find **strive** and click **Import**.
3. Before clicking Deploy, open the **Environment Variables** section and add these, one by one (Name on the left, Value on the right, then "Add"):

   | Name | Value |
   |---|---|
   | `APP_PIN` | Your login PIN — 6 to 8 digits you'll remember half-asleep, e.g. `472913` |
   | `APP_SECRET` | A long random string (40+ characters). Mash the keyboard or use a password generator. This signs your login and the email links — treat it like a password. |
   | `CRON_SECRET` | Another, different long random string. |
   | `TURSO_DATABASE_URL` | The `libsql://…` URL from Step 1 |
   | `TURSO_AUTH_TOKEN` | The long token from Step 1 |
   | `EMAIL_TO` | `travikumar133@gmail.com` |
   | `RESEND_API_KEY` | The `re_…` key from Step 2 |

4. Click **Deploy**. Wait ~2 minutes for the confetti.
5. Click through to your new site. The URL looks like `https://strive-xxxx.vercel.app`. **Copy that URL.**
6. One more variable now that you know the URL: go to your project's **Settings → Environment Variables**, add `APP_URL` = your URL **without a trailing slash** (e.g. `https://strive-xxxx.vercel.app`). Then go to **Deployments**, open the ⋯ menu on the latest deployment, and click **Redeploy** so it picks the variable up.
7. Open the site on your phone. You should see the PIN screen. Enter your PIN — you're in, with your Q3 quests and baseline scores already loaded.

### Step 4 — Wire up the alarm clock (GitHub)

The emails are triggered by a GitHub "Action" that pokes the app on a schedule. It needs to know the URL and the secret handshake:

1. Open your repo on **github.com** → **Settings** (the repo's settings, top tab) → **Secrets and variables** → **Actions**.
2. Click **New repository secret** twice:
   - Name `APP_URL`, value = your Vercel URL (again, no trailing slash).
   - Name `CRON_SECRET`, value = exactly the same string you gave Vercel for `CRON_SECRET`.
3. Go to the repo's **Actions** tab. If GitHub asks you to enable workflows, click enable. You should see **strive-cron** in the list.
4. Test it: click **strive-cron** → **Run workflow** → green **Run workflow** button. After ~30 seconds it shows a green check. (A green check means the poke worked; whether an email goes out depends on the time of day — that's correct behavior.)

### Step 5 — Prove the emails work (2 minutes)

1. On your phone, open the app → **More** (bottom right) → **Email check** → **✉️ Send me a test email**.
2. Open Gmail. The test email has two purple buttons. **Tap "✓ Read today."**
3. You'll see a big ✓ "Reading logged" — no login, nothing else to do.
4. Open the app's Today screen: Reading is green. **That's the whole system working end-to-end.**

(First email might land in Spam — mark it "Not spam" once and Gmail learns.)

### Step 6 — Install on your iPhone

1. Open your Vercel URL in **Safari** (must be Safari, not Chrome, not the Gmail in-app browser).
2. Tap the **Share** button (square with the up-arrow, bottom middle).
3. Scroll down, tap **Add to Home Screen**, then **Add**.
4. A STRIVE icon (purple rising arrow on dark) appears on your home screen. It opens full-screen like a real app, dark theme, no browser bars.

Done. From here the system runs itself.

---

## Part 3 — Living with STRIVE

### The email schedule (all IST)

| When | What |
|---|---|
| Sat & Sun 8:30 am | Swim reminder (session 10:00–11:30) with a one-tap "✓ Swam today" button. Skipped if you already logged it. |
| Daily 9:00 pm | Only if Reading or Planning is unticked — gentle nudge with one-tap buttons for whatever's open. |
| Sunday 6:30 pm | Weekly digest: the week's habit grid, streaks, quest %, any "missed twice" flags, and one reflection question. |
| Friday before the first Saturday, 6:00 pm | "Tomorrow is Stock Day" with the money checklist. |
| First Saturday 9:00 am | Monthly: re-score the 10 areas + month-end close reminder. |

No email is ever sent twice for the same trigger — even if the scheduler misfires or runs twice.

### Changing email times

App → **More → Email times (IST)** → adjust → **Save times**. That's it for any change of an hour or less-ish: a background sweep runs every hour from 7:00–23:00 IST and picks up your new times.

If you move something outside 7:00–23:00 IST, also update the schedule lines in `.github/workflows/cron.yml` — you can edit that file directly on github.com (open the file → pencil icon → change → **Commit changes**). The comments in the file show which line is which; remember its times are in UTC, which is IST minus 5:30.

### Editing quests

**Quests** tab → **Edit** on a quest card. You can rename the quest, change/delete items, and add new ones. Tap **Done** to leave edit mode; ticking items is just tapping them normally. In the last week of a quarter (and after it ends) each card shows a **Score & archive** box — give it 1–10 and it moves to the Archive below, forever visible, never deleted. Then create the next quarter's quests right there.

### Re-scoring (first weekend of the month)

The monthly email links you straight to the Scoreboard. Nudge each area with the − / + steppers, then hit **Save monthly snapshot**. The sparkline and the "vs baseline" delta update from your snapshots, and any area that fell 2+ points since the last snapshot gets a ⚑ flag.

### Getting your data out (never locked in)

**More → Your data → Export everything (JSON)** downloads one file with every score, snapshot, quest, habit tick, milestone and monthly checklist. Keep a copy anywhere you like. The same screen imports that file (or your old tracker's backup) into any fresh STRIVE.

### Rule-breaks

Unticking a done habit, editing past days, unticking a milestone — all allowed, all noted (never blocked, never judged). The notes live in **More → Notes to self (audit)**.

---

## Part 4 — If something breaks

| Symptom | Fix |
|---|---|
| No emails arriving | Gmail Spam folder first. Then GitHub → Actions tab: are the runs green? If red, open one and check that `APP_URL` / `CRON_SECRET` secrets match what Vercel has. Then app → More → "Send me a test email" — if that fails, the error message will name the culprit (usually the Resend key). |
| "Couldn't send: …restricted to send to your own email…" | You signed up to Resend with a different address than `EMAIL_TO`. Either sign up again with travikumar133@gmail.com, or verify a domain in Resend. |
| Forgot the PIN | Vercel → Project → Settings → Environment Variables → edit `APP_PIN` → Redeploy. |
| Magic links say "Not found" | The link was built with an old `APP_SECRET`. Links from emails sent before a secret change die with the old secret — new emails work. |
| App shows old data after a change | Pull down to refresh; the app prefers fresh data but caches for offline use. |
| Want to start 100% fresh | Turso dashboard → delete the `strive` database → create a new one with the same name (the app rebuilds and re-seeds itself on the next visit). Export first! |

---

## For developers

Next.js 14 (App Router) + TypeScript. Turso/libsql for data, Resend (or Gmail SMTP via `EMAIL_PROVIDER=smtp`) for mail, GitHub Actions as the scheduler hitting `/api/cron/tick`, which is idempotent (every email has a unique key claimed atomically in the DB before sending).

- All date/streak/trigger logic is pure and lives in `lib/dates.ts`, `lib/streaks.ts`, `lib/cron.ts` — everything runs on IST via a single conversion point, never the server's timezone.
- `npm test` — 55 unit tests: streak rules (perfect weekends across month boundaries, unticked-today grace, IST midnight edges), first-Saturday math for all of 2026, and a simulated full week where every cron tick runs twice and must produce exactly 8 emails, no duplicates.
- `npm run dev` — local dev with a file-based SQLite DB (`.env.local` from `.env.example`).
- `npm run icons` — regenerates PWA icons from the inline SVG (sharp).
- Lighthouse PWA audit (v11) scores 100; installability passes.
