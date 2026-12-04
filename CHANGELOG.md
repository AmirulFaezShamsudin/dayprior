# Changelog

## 0.5.2 — 4 December 2026

### Changed
- Cloud backup also reads the public `NEXT_PUBLIC_SUPABASE_*` variables created by Vercel's Supabase integration, so no variables need adding by hand. Secret keys are never included in the app (verified).

## 0.5.1 — 4 December 2026

### Changed
- Cloud backup now signs in with email + password (with Create account the first time). The 6-digit code needed edited email templates, which Supabase's free plan only allows with custom SMTP. CLOUD_SETUP.md updated: no template changes needed.

## 0.5.0 — 4 December 2026 (Phase 4 + cloud backup)

### Added
- Repeating tasks: Daily, Weekdays, Weekly, Monthly, chosen days of the week, or every N days (task sheet → More options → Repeat). Each copy is a normal task; completing or deleting one affects only that copy. Copies are created for today and tomorrow; after a long absence only the most recent missed copy is created. Duplicates are impossible (each copy's id is series + date). Editing a copy updates it and all future copies; choosing "Never" stops the series after that copy.
- History page: this week (Mon–Sun bars, vs last week), this month (done, work, personal, active days, vs last month), and each day's checklist ("6 of 8 done") with Reopen.
- Daily checklist snapshots saved automatically for History.
- Estimated time per task (15m, 30m, 1h, 2h or custom) and "Estimated time left" on Today.
- Settings → Customise scoring: urgency weights, significance weights and level thresholds, with validation and Reset to defaults. The priority explanation shows the current values.
- Upcoming → Repeating: every repeating task with its rule and next date.
- Cloud backup (Supabase): sign-in, automatic one-way backup about 10 s after changes, Back up / Restore from cloud, safety pause for empty phones. See CLOUD_SETUP.md.

### Changed
- Database version 2 (adds repeating series and history); existing data is upgraded automatically.
- Backup files are format 2 and include repeating tasks and history; format 1 files still restore.
- 43 new automated tests (122 total).

## 0.3.0 — 2 December 2026 (Phase 3)

### Added
- Offline support: the app's files are saved on the phone by a service worker, so DayPrior opens without internet. A banner offers "Update" when a new version is available.
- Settings → Appearance: Light, Dark or System (remembered; no white flash on launch).
- Settings → Timezone (default Asia/Kuala_Lumpur).
- Settings → How priority is calculated.
- CSV export for Excel/Numbers (formula-safe, UTF-8).
- Trash: deleted tasks kept 30 days, then removed automatically on launch. Restore, delete permanently, or empty the Trash, each permanent action confirmed first.
- Storage status (whether iOS has granted protected storage) and app version in Settings.
- TESTING.md: iPhone testing checklist.
- 6 new automated tests (79 total).

### Changed
- Restore confirmation now states it also replaces the Trash.

## 0.2.0 — 2 December 2026 (Phase 2)

### Added
- Morning Planning: review carried-over tasks (keep, or move to tomorrow / next week / someday / a date) and deadlines in the next 7 days (tick to add to today). "Plan my day" banner until done; "Plan" button afterwards.
- Upcoming page: Tomorrow, Next 7 days, Later, Deadlines (next 14 days), Someday, each with a "Today" button and Undo.
- All Tasks page: search (title, notes, subtasks), filters for status, category, priority level and deadline, and four sort orders.
- Pin to top (in the task sheet under More options). Pinned tasks show a pin icon; their score is unchanged.
- Subtasks: add, tick and remove steps; progress shown on the task row.
- Settings → Backup: export all tasks as JSON (via the iPhone Share sheet), restore from a backup with full validation and confirmation. A failed or invalid restore never changes existing data. Shows days since last backup.
- 25 new automated tests (73 total).

## 0.1.0 — 2 December 2026 (Phase 1)

### Added
- Today page: date, progress bar, planned/done/left/overdue counts.
- Work and Personal sections, sorted by priority, collapsible; completed tasks collapsed underneath.
- Bottom-sheet task form: title, category, significance (1–5), planned date, deadline, notes; live priority preview; remembers last category and significance.
- Priority = urgency × significance, with Critical/High/Medium/Low labels and colours.
- Sorting: open first, pinned, score, deadline, significance, creation time.
- Unfinished tasks from earlier days carried forward with a "from …" badge.
- Undo for completing and deleting tasks.
- Local storage in IndexedDB; persistent-storage request.
- Automatic light/dark mode following the iPhone setting.
- Home Screen manifest and icons; iPhone safe-area support.
- 48 automated tests.
