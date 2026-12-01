---
title: "PRD-008: Review State Persistence — Durable Unlocking & Draft Resume"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-01"
status: "Complete"
priority: "Medium — closes two gaps left by PRD-007 and ADR-018"
---

## Problem

Two pieces of review state do not survive what learners actually do.

1. **Unlocking is session-scoped.** The "highest reached slide index" that decides which review scopes are complete lives in `sessionStorage` (`highest_reached_<course>`). In a fresh browser session every scope is locked until the learner advances again. PRD-007's Due review and its due-count badge draw only from completed scopes, so a returning learner sees no badge and an empty Due review, which defeats spaced review's purpose of prompting people when they come back. The same gap makes `ReviewMenu` show every scope as locked after a restart.
2. **Draft resume is specified but not wired.** `docs/review.prd.md` §13.3–13.4 requires review progress to be saved after every slide and a resume-or-discard offer on course load. `saveDraftState`, `getDraftState`, the draft schema and `ReviewDraftState` exist, but nothing calls them. A refresh mid-review silently loses the session. (Schedule updates are already saved per answered slide, so scheduling is unaffected; the loss is the session itself, its score and its `ReviewRecord`.)

## Scope

**In scope:**
- Persist the highest reached slide index per course in `localStorage`, validated by a Zod schema (ADR-003), and make every reader use it.
- One-time carry-over of an existing `sessionStorage` value, and a floor derived from the learner's restored course position, so existing learners are not locked out after upgrade.
- Save a review draft after every answered slide, for all scope types including `'due'`.
- Offer **Resume** or **Discard** on course load when a draft exists (review PRD §13.4); clear drafts on completion, quit and discard.
- Safe handling of stale drafts (course content changed since the draft was saved).
- Refresh the due-count whenever the persisted unlock index changes.

**Out of scope:**
- Changing the unlock rule itself (review PRD §9: complete = highest reached ≥ boundary index).
- Cross-device sync or server storage (ADR-004).
- Reviewing NGN item types, per-module mastery views, or schedule changes.
- Changes to course YAML (ADR-026).

## Design

### Durable highest-reached index

- Key: `highest_reached_<courseName>` in `localStorage`, value `number` (integer ≥ −1), schema registered per course like the other review keys. Written only when the new index exceeds the stored one (as today).
- Reads and writes go through `reviewStorage.ts`; `getHighestReachedIndex` / `setHighestReachedIndex` keep their names and signatures so `IndexPage.vue`, `ReviewMenu.vue` and `scheduleService.ts` need no call-site changes beyond tests.
- **Migration, at first read per course:** if no durable value exists, take the legacy `sessionStorage` value (if any), and floor it with the position derived from the restored course progress (see below). Persist the result. The legacy session key is then ignored.
- **Floor from restored progress:** learners who finished lessons before this epic shipped have nothing stored. The course already restores the learner's slide position on load from `SaveData`; on course load the highest reached index is raised to that restored position if it is higher. The exact source of the restored index is confirmed in T-020.
- The key is user progress, not a derived cache, so it is never pruned and never cleared by schedule or review resets. "Start over" (`startOver.ts`) calls `localStorage.clear()`, so it clears the key with everything else (confirmed in T-040).

### Draft persistence

- After each answered slide (in `ReviewSession.vue`, the same place the schedule is updated), write a `ReviewDraftState` with `currentIndex` pointing at the next unanswered slide and the accumulated `results`. The draft is written when the session starts as well, so an immediate refresh keeps the session.
- Draft is cleared on: completion (before the `ReviewRecord` is appended), quit, and discard. A new session overwrites any existing draft (one per course).
- `ReviewDraftState.scopeType` already accepts `'due'` through the shared schema; Due drafts store the selected slides exactly like any other session (`sourceTxt`, or `vocabTerm`/`vocabAns`/`vocabOptions` for synthesised vocab slides).
- **Resume flow:** after the course has loaded, if a draft exists, show a prompt ("You have an unfinished review of <scope>. Resume or discard?") before normal navigation. Resume rebuilds the slides with `deserializeSlides` against the live course pool and re-enters `ReviewSession` at `currentIndex`. Discard clears the draft; no `ReviewRecord` is written.
- **No double scheduling:** the transition is applied when a slide is answered, and a resumed session starts at `currentIndex`, so an already-answered slide is never re-applied. Tests assert that resuming does not change the schedule.
- **Stale drafts:** if `deserializeSlides` cannot find a `sourceTxt` in the live course, the draft is discarded, a telemetry event is emitted, and the learner is told in neutral wording that the review could not be restored. Never throw into the app shell.
- **Interaction with boundary prompts:** the resume prompt appears once per course load and before any boundary prompt. Resuming a session launched from a boundary prompt does not re-trigger that prompt's completion callback; the learner returns to the slide they were on.

### Tone

New learner-facing copy follows `docs/prd.gamification.md`: neutral and encouraging, no punitive wording.

## Success Criteria

- After completing a lesson and reopening the app in a new browser session, that lesson's scope is unlocked, its Due items count in the badge, and `ReviewMenu` shows it as launchable.
- A learner with prior progress and no stored index is unlocked up to their restored position on first load after upgrade.
- Refreshing mid-review offers Resume; resuming continues at the next unanswered slide with prior results intact, completes with a correct score, and appends exactly one `ReviewRecord`.
- Resuming never changes the schedule for already-answered slides.
- Discard and Quit leave no draft; a stale draft is discarded without an error.
- Due reviews can be resumed.
- No change to course YAML, `SaveData` shape, or the unlock rule.
- `make` passes (lint, type-check, unit tests, coverage), Cypress e2e passes, and the replay snapshot differs from the baseline only by the removed `session.highest_reached_<course>` key (the journey ends with Start Over, which clears the new durable `localStorage` key).

## Testing

- Unit tests for highest-reached storage: round trip, only-increases rule, Zod validation, corrupt-data fallback, legacy `sessionStorage` carry-over, and the restored-position floor.
- Unit tests for draft lifecycle: save on start and per slide, clear on completion, quit and discard, overwrite by a new session, stale-draft discard with telemetry, vocab-synthesised and Due slides round-trip.
- Idempotence test: resume at `currentIndex` leaves the schedule unchanged for answered slides.
- Component tests for the resume prompt (offered, resume, discard) and for `ReviewMenu` unlock state sourced from the durable index.
- e2e: answer part of a review, reload, resume and complete; and a new-session check that a completed lesson's scope is unlocked and the due badge appears (seed storage as needed; keep selectors in lockstep per ADR-022).
- Differential replay snapshot (ADR-015) before and after, using the timestamp-stable differ, to confirm only the intended key changed.

## Future Considerations

- Per-module mastery view built on the schedule (follow-up to PRD-007).
- Review and scheduling for NGN item types.
- Resuming an interrupted *boundary prompt* (as distinct from a started session).
