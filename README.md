# DayPrior

A personal task manager for iPhone that ranks your daily checklist automatically by **deadline × significance**. It runs as a Progressive Web App (PWA): it lives on your Home Screen like a normal app, with no App Store needed.

Tasks are stored **on your device**. Nothing is sent anywhere unless you turn on cloud backup, which copies them to your own private Supabase project.

## Status

**0.5.0 (Phase 4 + cloud backup)** — Today, Morning Planning, Upcoming, All Tasks, History, repeating tasks, pinning, subtasks, estimated time, custom scoring, JSON/CSV export, Trash, Light/Dark/System, offline use, and optional Supabase cloud backup ([CLOUD_SETUP.md](CLOUD_SETUP.md)). See [TESTING.md](TESTING.md) for the iPhone checklist. See [ROADMAP.md](ROADMAP.md).

## How priority works

```
Priority = Urgency × Significance
```

| Deadline | Urgency |
|---|---|
| Overdue | 6 |
| Today | 5 |
| Tomorrow | 4 |
| In 2–3 days | 3 |
| In 4–7 days | 2 |
| More than 7 days / none | 1 |

Significance is 1 (Optional) to 5 (Critical). Scores 20–30 are **Critical** (red), 12–19 **High** (orange), 6–11 **Medium** (blue), 1–5 **Low** (grey). Days are calendar days in the Asia/Kuala_Lumpur timezone.

## Running it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install        # once, downloads the libraries
npm run dev        # starts the app at http://localhost:5173
npm test           # runs the automated tests
npm run build      # makes the production version in dist/
```

## Putting it on your iPhone

1. Create a free account on [GitHub](https://github.com) and a new **private** repository called `dayprior`.
2. Upload this folder to it (GitHub Desktop is the easiest way).
3. Create a free account on [Vercel](https://vercel.com), choose **Add New → Project**, and import the `dayprior` repository. Vercel detects Vite automatically; click **Deploy**.
4. On your iPhone, open the address Vercel gives you (e.g. `https://dayprior-xxxx.vercel.app`) in **Safari**.
5. Tap **Share → Add to Home Screen → Add**.
6. Open DayPrior **from the Home Screen icon** from now on.

> ⚠️ The Home Screen app and the Safari tab keep **separate** data. Always use the Home Screen icon. Deleting the icon deletes your tasks.

**Back up regularly:** Settings → Back up now → Save to Files (or iCloud Drive).

Every time new code is pushed to GitHub, Vercel updates the app automatically. To get the update on your phone, close DayPrior fully (swipe it away) and reopen it.

## Project documents

- [ROADMAP.md](ROADMAP.md) — phases and progress
- [ARCHITECTURE.md](ARCHITECTURE.md) — how the code is organised and why
- [CHANGELOG.md](CHANGELOG.md) — what changed in each version
- [CLAUDE.md](CLAUDE.md) — working rules for the AI assistant
