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

## Phase 3 — PWA and reliability ✅ (built; real-iPhone test pending GitHub/Vercel setup)
- [x] Full offline support (service worker) with "Update available" prompt
- [x] Manual Light / Dark / System setting
- [x] Timezone setting
- [x] CSV export
- [x] Trash with 30-day purge and confirmed permanent deletion
- [x] Settings page (appearance, timezone, priority explanation, backup, export, Trash, storage status)
- [x] Mobile testing checklist (TESTING.md)
- [ ] Run TESTING.md on a real iPhone

## After Phase 3 — Supabase cloud backup (needs go-ahead)
- [ ] Email magic-link sign-in, row-level security, one-way backup and restore

## Phase 4 — Advanced productivity
- [ ] Recurring tasks (daily, weekly, monthly, selected days, custom interval)
- [ ] History page with daily checklists and weekly/monthly summaries
- [ ] Configurable scoring weights and thresholds
- [ ] Estimated duration

## Phase 5 — Full sync (only if explicitly approved)
- [ ] Evaluate two-way sync across devices
