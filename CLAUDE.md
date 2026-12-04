# CLAUDE.md — working rules for this project

## About the owner
- Sole user. Works in research coordination / lab management, Kuala Lumpur.
- Lower-intermediate coding knowledge: explain decisions plainly, avoid unnecessary complexity, give step-by-step iPhone testing instructions after each milestone.

## Approved decisions (2 Dec 2026)
1. Vite + React + TypeScript + Tailwind v4 + Dexie (not Next.js).
2. Priority formula exactly as specified; a no-deadline task scores at most 5 (Low). Pinning (Phase 2) covers important undated tasks. Weights become configurable in Phase 4.
3. Deadlines and planned dates are date-only (`"YYYY-MM-DD"`), no time of day.
4. Carry-forward: today's list = open tasks with `plannedDate <= today`. Never rewrite `plannedDate` automatically; `originalPlannedDate` is never changed.
5. Completed tasks sort by most recently completed; pinned tasks unpin when completed.
6. Deletes are soft (`deletedAt`) with Undo; Trash with 30-day purge comes later. Permanent deletion always asks for confirmation.
7. Basic manifest from Phase 1 so the owner can test the installed app early.
8. Notifications dropped (they would need a push server).
9. Weeks start on Monday.
10. Cloud: Supabase **one-way cloud backup** (no encryption). Built in 0.5.0; sign-in by email + password (links open in Safari, whose storage is separate; OTP code needs custom SMTP to edit templates on the free plan). Safety pause if the phone is empty or would remove most cloud tasks.
11. Repeating tasks: copies created up to tomorrow; only the most recent missed copy is back-filled; copy id = `<seriesId>:<date>`; editing a copy updates it and future copies; "Never" stops after that copy.
12. Scoring weights/thresholds configurable in Settings (defaults = original spec).

## Rules
- Never send task data anywhere except the owner's own Supabase project (cloud backup, only when signed in). No analytics, no public endpoints, no service_role key in the app.
- Priority logic must stay deterministic. Scores are computed on display, never stored.
- All database access goes through the repositories in `src/data/`.
- Domain logic in `src/domain/` stays pure (no React, no database) and fully tested.
- Write or update tests before changing scoring, sorting or carry-forward rules. `npm test` must pass.
- Complete, test and review one phase before starting the next. Update CHANGELOG.md and ROADMAP.md at the end of each phase.
- Deployed on Vercel from the owner's private GitHub repo `dayprior`. Phase 4 + cloud backup (0.5.0) awaiting iPhone review; Supabase setup per CLOUD_SETUP.md.
- Phase 5 (two-way sync) only with explicit approval.
- Keep it simple. Avoid new dependencies unless clearly justified.
