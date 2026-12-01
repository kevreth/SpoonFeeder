---
title: "TSK-008: Review State Persistence — Durable Unlocking & Draft Resume"
prd: "PRD-008-review-state-persistence.md"
created: "2026-12-01"
status: "Done"
---

## Setup

- [x] **T-001** Pull the latest `main` and create branch `feat/008-review-state-persistence`
- [x] **T-002** Re-read review PRD §9 and §13.3–13.4, ADR-003, ADR-011, ADR-018 and ADR-023 to confirm constraints
- [x] **T-003** Record a baseline snapshot with `yarn test:e2e:snapshot` and re-record the stored baseline (ADR-015) before any code changes

## Durable highest-reached index

- [x] **T-010** Add a Zod schema for the index and register it per course (`highest_reached_<courseName>`, `localStorage`) in `spoonfeederSchemas.ts`
- [x] **T-020** Find where the restored course position comes from on load (`restored` in the slide store / `SaveData`) and define the "restored position" floor; record the finding in `DEC-008.jsonl`
- [x] **T-030** Move `getHighestReachedIndex` / `setHighestReachedIndex` in `reviewStorage.ts` to the durable key, keeping signatures and the only-increases rule; fall back to −1 on corrupt data
- [x] **T-035** Implement the one-time migration: legacy `sessionStorage` value and restored-position floor, persisted at first read
- [x] **T-040** Confirm "Start over" (`startOver.ts`) clears the durable index along with course progress; add it if missing (it calls `localStorage.clear()`, so no change needed)
- [x] **T-050** Call `refreshDueState()` after the persisted index changes and after migration on course load, so the badge is correct on first paint

## Draft persistence and resume

- [x] **T-110** Write a draft when a review session starts and after each answered slide, in `ReviewSession.vue` next to the schedule update; `currentIndex` points at the next unanswered slide
- [x] **T-120** Clear the draft on completion (before appending the `ReviewRecord`), quit and discard; ensure a new session overwrites any existing draft
- [x] **T-130** Build the resume prompt component (copy per the tone rule) and show it once after course load when a draft exists, ahead of any boundary prompt
- [x] **T-140** Implement Resume: rebuild slides via `deserializeSlides` against the live course pool and re-enter the session at `currentIndex` with stored `results`; implement Discard
- [x] **T-150** Handle stale drafts: on `deserializeSlides` failure discard the draft, emit a telemetry event, show neutral wording; never throw
- [x] **T-160** Verify Due drafts (including synthesised vocab slides) round-trip and resume
- [x] **T-170** Verify resuming does not re-apply the schedule transition for answered slides and that exactly one `ReviewRecord` is appended on completion

## Tests

- [x] **T-210** Unit tests for highest-reached storage: round trip, only-increases, validation, corrupt-data fallback, legacy carry-over, restored-position floor
- [x] **T-220** Unit tests for the draft lifecycle: save on start and per slide, clear on completion/quit/discard, overwrite, stale-draft discard with telemetry, Due and vocab round-trip
- [x] **T-230** Idempotence test: resume leaves the schedule unchanged for answered slides
- [x] **T-240** Component tests for the resume prompt and for `ReviewMenu` unlock state from the durable index
- [x] **T-250** e2e: answer part of a review, reload, resume, complete; and new-session unlock plus due badge (keep selectors in lockstep per ADR-022)

## Docs

- [x] **T-310** Update `docs/review.prd.md`: §9 (index is durable, with migration) and §13.3/13.4 if the as-built flow differs; storage key table (§14.3) gains `highest_reached_<courseName>`
- [x] **T-320** Add the PRD-007 follow-up note that the badge now survives new sessions; update `docs/STATUS.md` if status changes
- [x] **T-330** Append implementation decisions to `DEC-008.jsonl`

## Validation

- [x] **T-900** Run `make` — lint, type-check and unit tests with 0 failures
- [x] **T-910** Run `make coverage` — meets the project threshold
- [x] **T-920** Run `yarn test:e2e` against the dev server — 0 failures
- [x] **T-930** Record a post-change snapshot and diff against the T-003 baseline with the stable differ; the only difference is the removed `session.highest_reached_<courseName>` key (Start Over clears the durable key)
- [x] **T-940** Manual smoke test: complete a lesson, close and reopen the tab, confirm the scope is unlocked and the badge shows; start a review, refresh, resume and finish
- [x] **T-950** Confirm the session is on the host, then run `make pipeline` from the workspace root and resolve every open issue for this repo in `/workspace/crucible/dashboard/audit.json`
- [x] **T-960** Update `docs/RUN.md`, set TSK status to Done, and set the PRD status to Complete in the PRD and `REGISTRY.md`
- [x] **T-970** Commit with a detailed message and push with `git push -u origin feat/008-review-state-persistence`
