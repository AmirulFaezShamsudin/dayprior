# Architecture

DayPrior is a single-page web app that runs entirely in the browser. There is no server: the hosting service (Vercel) only delivers the app's files. Tasks are stored on the device in IndexedDB.

## Layers

```
src/
  pages/        Screens (Today, Upcoming, AllTasks, Settings)
  components/   Reusable UI (TaskRow, TaskSection, TaskSheet, MorningPlanning, PriorityBadge, UndoToast, PageHeader)
  hooks/        React helpers (useToday, useTaskEditor, useSettings, useCloudBackup, useLocalFlag, useLocalString)
  utils/        share.ts (Share sheet / download)
  domain/       Pure logic — no React, no database. Fully unit-tested.
    types.ts      Task type and labels
    dates.ts      Calendar-date maths in the app timezone
    priority.ts   Urgency, score, classification
    sorting.ts    Ordering rules
    today.ts      Which tasks are on today's list; summary numbers
    planning.ts   Morning Planning lists
    upcoming.ts   Upcoming page groups
    filters.ts    Search, filters and sorting for All Tasks
    backup.ts     Backup file format and validation
    csv.ts        CSV export
    trash.ts      Trash retention rules
    recurrence.ts Repeat rules and occurrence generation
    history.ts    Day logs, weekly/monthly summaries
    cloudSync.ts  Cloud backup plan and safety rules
  data/
    db.ts         Dexie database definition (only imported by taskRepo)
    taskRepo.ts   Reads and writes tasks
    seriesRepo.ts Repeating series and their copies
    historyRepo.ts Daily checklist snapshots
    backupRepo.ts Whole-database export / restore
    cloud.ts      Supabase sign-in and backup (network)
```

Each layer only uses the layers below it: pages → components/hooks → domain + data.

## Key design choices

**Scores are calculated, never stored.** `getPriority(task, today)` runs every time the screen draws. `useToday()` holds the current date and refreshes it when the app opens, returns from the background, or passes midnight. A changed date, deadline or significance therefore updates every score immediately with no extra code.

**Dates are plain strings.** Planned dates and deadlines are `"YYYY-MM-DD"`. `todayKey()` converts "now" into that format for Asia/Kuala_Lumpur using the browser's built-in `Intl` API. Day differences are counted in calendar days, so "due tomorrow" at 11:59 pm is still tomorrow.

**Carry-forward is a query, not a rewrite.** Today's list is every open task with `plannedDate <= today`. Old tasks show a "from <date>" badge; their stored dates are never touched.

**Live data.** `useLiveQuery` from `dexie-react-hooks` re-reads tasks whenever the database changes, so the list updates instantly after any edit.

**Cloud-ready records.** Every task has a stable id, `updatedAt` and soft-delete `deletedAt`, which is what the cloud backup relies on.

## Local storage limitations

- Data lives in one browser on one device. The Safari tab and the Home Screen app have **separate** storage.
- Removing the Home Screen icon, or clearing Safari website data, deletes everything.
- iOS may clear storage for sites not used in a while; installed Home Screen apps are generally exempt but this is not guaranteed. The app requests persistent storage on launch.
- Cloud backup (once set up) and JSON file backups are the copies outside the phone.

## Repeating tasks

A `Series` (table `series`) holds the rule and a template. On launch and at midnight, `seriesRepo.generateAll(today)` creates copies up to tomorrow. A copy's id is `<seriesId>:<date>`, so the same copy can never exist twice, and a deleted copy is never re-created. If the app was not opened for a while, only the most recent missed copy is created.

## Configurable scoring

`priority.ts` keeps the active `ScoringConfig` (set by `useSettings` from Settings). All scoring functions also take an explicit config, which the tests use. When the config changes, the page area re-mounts so every list re-sorts.

## History

While Today is open, a `DayLog` (date, planned ids, completed ids) is saved for that day. History combines logs with completion times to show "x of y done" per day.

## Cloud backup

Optional; active only when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set. Table `backups` (one row per task / series / day log, JSON `data`) with Row Level Security (`supabase/setup.sql`). `useCloudBackup` watches local data and, about 10 s after a change, makes the cloud match the phone (`planMirror`: upsert all, remove rows the phone no longer has). Safety: if the phone has no tasks while the cloud has some, or a large share of cloud tasks would be removed, it pauses and asks. Sign-in uses email + password: a sign-in link would open in Safari, whose storage is separate from the Home Screen app, and an emailed code needs editable templates (custom SMTP).

## Offline and updates

`vite-plugin-pwa` generates a service worker that stores the app's own files (HTML, JS, CSS, icons) on the phone, so DayPrior opens with no connection. Task data never touches the service worker; it lives in IndexedDB. When a new version is deployed, the worker downloads it in the background and `UpdatePrompt` asks before switching.

## Settings and appearance

Settings (theme, timezone) are kept in `localStorage` via `useSettings`. Dark mode is a `dark` class on `<html>`; a tiny script in `index.html` sets it before the first paint to avoid a white flash.

## Backup and restore

Backups contain every task, including soft-deleted ones. A restore file is fully validated before anything is written, then `replaceAll` swaps all tasks inside one database transaction, so an invalid or failed restore leaves existing data untouched.

## Testing

`npm test` runs Vitest:
- `domain/priority.test.ts` — every urgency band, classification thresholds, date changes, timezone edge cases.
- `domain/sorting.test.ts` — every tie-breaker, pinning, completed ordering, carry-forward and the Today summary.
- `domain/phase2.test.ts` — Morning Planning lists, Upcoming groups, every filter and sort, backup validation.
- `data/taskRepo.test.ts` — applying a morning plan, pinning, backup/restore and failed-restore safety, plus create, update, complete, soft delete/restore, and data surviving a database reopen (simulating a refresh), using an in-memory IndexedDB.
