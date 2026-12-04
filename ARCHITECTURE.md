# Architecture

DayPrior is a single-page web app that runs entirely in the browser. There is no server: the hosting service (Vercel) only delivers the app's files. Tasks are stored on the device in IndexedDB.

## Layers

```
src/
  pages/        Screens (Today, Upcoming, AllTasks, Settings)
  components/   Reusable UI (TaskRow, TaskSection, TaskSheet, MorningPlanning, PriorityBadge, UndoToast, PageHeader)
  hooks/        React helpers (useToday, useTaskEditor, useSettings, useLocalFlag, useLocalString)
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
  data/
    db.ts         Dexie database definition (only imported by taskRepo)
    taskRepo.ts   The only code that reads or writes tasks
```

Each layer only uses the layers below it: pages → components/hooks → domain + data.

## Key design choices

**Scores are calculated, never stored.** `getPriority(task, today)` runs every time the screen draws. `useToday()` holds the current date and refreshes it when the app opens, returns from the background, or passes midnight. A changed date, deadline or significance therefore updates every score immediately with no extra code.

**Dates are plain strings.** Planned dates and deadlines are `"YYYY-MM-DD"`. `todayKey()` converts "now" into that format for Asia/Kuala_Lumpur using the browser's built-in `Intl` API. Day differences are counted in calendar days, so "due tomorrow" at 11:59 pm is still tomorrow.

**Carry-forward is a query, not a rewrite.** Today's list is every open task with `plannedDate <= today`. Old tasks show a "from <date>" badge; their stored dates are never touched.

**Live data.** `useLiveQuery` from `dexie-react-hooks` re-reads tasks whenever the database changes, so the list updates instantly after any edit.

**Ready for cloud backup.** Every task has a UUID, `updatedAt` (set on every change by the repository), and soft-delete `deletedAt`. A future Supabase backup only needs a new module that reads changes from the repository and uploads them; the UI and domain code stay as they are.

## Local storage limitations

- Data lives in one browser on one device. The Safari tab and the Home Screen app have **separate** storage.
- Removing the Home Screen icon, or clearing Safari website data, deletes everything.
- iOS may clear storage for sites not used in a while; installed Home Screen apps are generally exempt but this is not guaranteed. The app requests persistent storage on launch.
- JSON backup (Settings) is the only copy outside the phone until cloud backup arrives. Back up weekly.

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
