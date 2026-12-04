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
10. Cloud: Supabase **one-way cloud backup** after Phase 3 (no encryption initially). Requires the owner's go-ahead before starting.

## Rules
- Never send task data to external services, add analytics, or expose public endpoints.
- Priority logic must stay deterministic. Scores are computed on display, never stored.
- All database access goes through `src/data/taskRepo.ts`.
- Domain logic in `src/domain/` stays pure (no React, no database) and fully tested.
- Write or update tests before changing scoring, sorting or carry-forward rules. `npm test` must pass.
- Complete, test and review one phase before starting the next. Update CHANGELOG.md and ROADMAP.md at the end of each phase.
- Phase 3 done in code; the owner has not yet set up GitHub/Vercel, so real-iPhone testing (TESTING.md) is still pending.
- Keep it simple. Avoid new dependencies unless clearly justified.
