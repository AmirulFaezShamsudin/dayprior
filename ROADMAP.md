# Roadmap

Each phase is completed, tested on iPhone and reviewed before the next begins.

## Phase 1 — MVP ✅
- [x] iPhone-first layout with safe areas and bottom navigation
- [x] Today page with date, progress bar and counts (planned, done, left, overdue)
- [x] Work and Personal sections, each collapsible, completed tasks collapsed below
- [x] Add / edit / delete in a bottom sheet, with Undo for completion and deletion
- [x] Significance and deadline selection, live priority preview
- [x] Automatic priority calculation, labels and sorting
- [x] Unfinished tasks from earlier days carried forward (marked "from …")
- [x] Recalculation on open, on return from background, and at midnight
- [x] Persistent local storage (IndexedDB) with persistent-storage request
- [x] Basic Home Screen manifest and icons
- [x] Automated tests for scoring, sorting, carry-forward and storage

## Phase 2 — Daily planning ✅
- [x] Morning Planning screen (carried over, deadlines this week, add new)
- [x] Upcoming page (tomorrow, next 7 days, later, deadlines, someday) with "Today" button
- [x] All Tasks page with search, category/priority/status/deadline filters and sorting
- [x] Task pinning
- [x] Subtasks
- [x] JSON backup and restore with validation (moved earlier: protects real data sooner)

## Phase 3 — PWA and reliability ✅
- [x] Full offline support (service worker) with "Update available" prompt
- [x] Manual Light / Dark / System setting
- [x] Timezone setting
- [x] CSV export
- [x] Trash with 30-day purge and confirmed permanent deletion
- [x] Settings page (appearance, timezone, priority explanation, backup, export, Trash, storage status)
- [x] Mobile testing checklist (TESTING.md)
- [x] Deployed to Vercel and installed on iPhone

## Phase 4 — Advanced productivity ✅ (built, awaiting iPhone review)
- [x] Recurring tasks (daily, weekdays, weekly, monthly, selected days, every N days); no duplicates
- [x] History page with daily checklists, reopen, weekly and monthly summaries
- [x] Configurable urgency weights, significance weights and thresholds
- [x] Estimated duration and "time left" on Today
- [x] Backups include repeating tasks and history (format 2; format 1 still restores)
- Notifications: dropped (need a push server)

## Supabase cloud backup ✅ (built; needs CLOUD_SETUP.md steps)
- [x] 6-digit email code sign-in (works inside the Home Screen app)
- [x] Row Level Security table (supabase/setup.sql)
- [x] Automatic one-way backup, manual backup, restore from cloud
- [x] Safety pause so an empty phone cannot wipe the cloud
- [ ] Owner sets up Supabase and Vercel environment variables

## Phase 5 — Full two-way sync (only if explicitly approved)
- [ ] Evaluate two-way sync across devices (cloud backup already covers phone loss)
