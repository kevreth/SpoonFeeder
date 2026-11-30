---
title: "TSK-008: Review State Persistence — Durable Unlocking & Draft Resume"
prd: "PRD-008-review-state-persistence.md"
created: "2026-12-01"
status: "TODO"
---

## Setup

- [ ] **T-001** Pull the latest `main` and create branch `feat/008-review-state-persistence`
- [ ] **T-002** Re-read review PRD §9 and §13.3–13.4, ADR-003, ADR-011, ADR-018 and ADR-023 to confirm constraints
- [ ] **T-003** Record a baseline snapshot with `yarn test:e2e:snapshot` and re-record the stored baseline (ADR-015) before any code changes

## Durable highest-reached index

- [ ] **T-010** Add a Zod schema for the index and register it per course (`highest_reached_<courseName>`, `localStorage`) in `spoonfeederSchemas.ts`
- [ ] **T-020** Find where the restored course position comes from on load (`restored` in the slide store / `SaveData`) and define the "restored position" floor; record the finding in `DEC-008.jsonl`
- [ ] **T-030** Move `getHighestReachedIndex` / `setHighestReachedIndex` in `reviewStorage.ts` to the durable key, keeping signatures and the only-increases rule; fall back to −1 on corrupt data
- [ ] **T-035** Implement the one-time migration: legacy `sessionStorage` value and restored-position floor, persisted at first read
- [ ] **T-040** Confirm "Start over" (`startOver.ts`) clears the durable index along with course progress; add it if missing
- [ ] **T-050** Call `refreshDueState()` after the persisted index changes and after migration on course load, so the badge is correct on first paint

## Draft persistence and resume

- [ ] **T-110** Write a draft when a review session starts and after each answered slide, in `ReviewSession.vue` next to the schedule update; `currentIndex` points at the next unanswered slide
- [ ] **T-120** Clear the draft on completion (before appending the `ReviewRecord`), quit and discard; ensure a new session overwrites any existing draft
- [ ] **T-130** Build the resume prompt component (copy per the tone rule) and show it once after course load when a draft exists, ahead of any boundary prompt
- [ ] **T-140** Implement Resume: rebuild slides via `deserializeSlides` against the live course pool and re-enter the session at `currentIndex` with stored `results`; implement Discard
- [ ] **T-150** Handle stale drafts: on `deserializeSlides` failure discard the draft, emit a telemetry event, show neutral wording; never throw
- [ ] **T-160** Verify Due drafts (including synthesised vocab slides) round-trip and resume
- [ ] **T-170** Verify resuming does not re-apply the schedule transition for answered slides and that exactly one `ReviewRecord` is appended on completion

## Tests

- [ ] **T-210** Unit tests for highest-reached storage: round trip, only-increases, validation, corrupt-data fallback, legacy carry-over, restored-position floor
- [ ] **T-220** Unit tests for the draft lifecycle: save on start and per slide, clear on completion/quit/discard, overwrite, stale-draft discard with telemetry, Due and vocab round-trip
- [ ] **T-230** Idempotence test: resume leaves the schedule unchanged for answered slides
- [ ] **T-240** Component tests for the resume prompt and for `ReviewMenu` unlock state from the durable index
- [ ] **T-250** e2e: answer part of a review, reload, resume, complete; and new-session unlock plus due badge (keep selectors in lockstep per ADR-022)

## Docs

- [ ] **T-310** Update `docs/review.prd.md`: §9 (index is durable, with migration) and §13.3/13.4 if the as-built flow differs; storage key table (§14.3) gains `highest_reached_<courseName>`
- [ ] **T-320** Add the PRD-007 follow-up note that the badge now survives new sessions; update `docs/STATUS.md` if status changes
- [ ] **T-330** Append implementation decisions to `DEC-008.jsonl`

## Validation

- [ ] **T-900** Run `make` — lint, type-check and unit tests with 0 failures
- [ ] **T-910** Run `make coverage` — meets the project threshold
- [ ] **T-920** Run `yarn test:e2e` against the dev server — 0 failures
- [ ] **T-930** Record a post-change snapshot and diff against the T-003 baseline with the stable differ; the only difference is `highest_reached_<courseName>` moving from session to local storage
- [ ] **T-940** Manual smoke test: complete a lesson, close and reopen the tab, confirm the scope is unlocked and the badge shows; start a review, refresh, resume and finish
- [ ] **T-950** Confirm the session is on the host, then run `make pipeline` from the workspace root and resolve every open issue for this repo in `/workspace/crucible/dashboard/audit.json`
- [ ] **T-960** Update `docs/RUN.md`, set TSK status to Done, and set the PRD status to Complete in the PRD and `REGISTRY.md`
- [ ] **T-970** Commit with a detailed message and push with `git push -u origin feat/008-review-state-persistence`
