# iPhone testing checklist

Run through this after each phase, using the app opened **from the Home Screen icon** (not a Safari tab). Tick each item; note anything odd.

## Install
- [ ] Safari → your Vercel address → Share → Add to Home Screen. Icon shows the blue DayPrior icon.
- [ ] Opening from the icon shows no Safari address bar (full-screen app).
- [ ] Nothing is hidden under the notch / Dynamic Island at the top or the home bar at the bottom.

## Daily use
- [ ] Add a Work and a Personal task. Each lands in the right section.
- [ ] Significance and deadline change the score preview in the sheet.
- [ ] Tasks are ordered highest score first; a pinned task sits on top with a pin icon.
- [ ] Complete a task → Undo bar appears → Undo works.
- [ ] Delete a task → Undo works. Delete again → it appears in Settings → Trash → Restore works.
- [ ] Typing in the task sheet does not zoom the page; the keyboard does not hide the Add button.
- [ ] Subtasks: add, tick, remove; the row shows e.g. "1/3".

## Planning and pages
- [ ] Morning Planning: untick a carried-over task, choose "Tomorrow"; it leaves today and appears in Upcoming → Tomorrow.
- [ ] Upcoming → "Today" button moves a task to today.
- [ ] All Tasks: search and each filter narrow the list; Reset filters restores it.

## Persistence and offline
- [ ] Swipe DayPrior away completely, reopen: all tasks are still there.
- [ ] Turn on Aeroplane Mode, reopen DayPrior: it opens and you can add / complete tasks.
- [ ] Turn Aeroplane Mode off again; nothing is lost.
- [ ] Next morning: yesterday's unfinished tasks show "from <date>", and scores have updated.

## Appearance
- [ ] Settings → Appearance: Light, Dark and System each work; System follows the iPhone's setting.
- [ ] The choice is remembered after closing and reopening.

## Backup
- [ ] Settings → Back up now → Save to Files. The file appears in the Files app.
- [ ] Settings → Export as CSV → open it in Numbers or Excel; columns look right.
- [ ] Settings → Restore from backup → pick the file → confirm. Tasks match the backup.
- [ ] Restore a non-backup file (any photo or PDF): an error appears and tasks are unchanged.

## Phase 4
- [ ] Add a task with Repeat → Daily: today's copy appears on Today, tomorrow's in Upcoming → Tomorrow; Upcoming → Repeating lists it.
- [ ] Complete today's copy: tomorrow's copy is unaffected.
- [ ] Edit a copy and choose Repeat → Never: future copies disappear, this one stays.
- [ ] Custom repeat on chosen days (e.g. Mon/Wed/Fri) appears only on those days.
- [ ] Set an estimated time on a few tasks: Today shows "Estimated time left".
- [ ] History shows this week, this month, and each day's checklist; Reopen works.
- [ ] Settings → Customise scoring: raise "No deadline" to 2, Save; scores update everywhere. Reset to defaults works.

## Cloud backup (after CLOUD_SETUP.md)
- [ ] Create account / sign in with email + password inside the Home Screen app.
- [ ] "Last cloud backup" updates ~10 s after adding a task.
- [ ] In Supabase → Table Editor → backups, rows appear.
- [ ] Restore from cloud asks first and brings the tasks back.

## Updates
- [ ] After a new version is deployed, reopening DayPrior shows "A new version is ready" → Update reloads it.
