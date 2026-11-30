---
title: "TSK-007: Spaced Review — Per-Exercise Scheduling & Due Reviews"
prd: "PRD-007-spaced-review.md"
created: "2026-11-24"
status: "In Progress"
---

## Setup

- [x] **T-001** Pull the latest `main` and create branch `feat/007-spaced-review`
- [x] **T-002** Read `docs/review.prd.md`, ADR-018, ADR-003, ADR-011 and ADR-026 to confirm constraints before changing the review module
- [x] **T-003** Write `docs/adr/027-spaced-review-ladder-and-keying.md` covering the fixed interval ladder versus SM-2/FSRS, correctness-only scheduling versus self-rating, `txt`-based keying with the `vocab:<term>` namespace, the accepted duplicate-`txt` collisions, and why a missed item is due the next local day rather than the same day
- [x] **T-004** Make the differential-replay differ timestamp-stable: in `scripts/differential-replay.ts`, normalise volatile fields (`ts`, `lastSeen`, `due`, review `date`) before comparing, with a test; confirm `yarn test:diff` passes on clean `main`
- [x] **T-005** Record a baseline storage snapshot with `yarn test:e2e:snapshot` and re-record the stored baseline with the stable differ, before any feature code changes (ADR-015)

## Schedule model and storage

- [x] **T-010** Add `ScheduleEntry` and the interval-ladder constant table (single exported module, no magic numbers elsewhere) in `src/ts/main/review/`
- [x] **T-020** Add `ScheduleStoreSchema` (Zod) and register it for `srs_<courseName>` in `spoonfeederSchemas.ts`
- [x] **T-030** Add schedule read/write/clear functions to `reviewStorage.ts`, with corrupt-data fallback to an empty store
- [x] **T-035** Add a local-day helper (day start from a timestamp and an injectable timezone-offset function) in `src/ts/main/review/`; `Clock` only exposes `now()`, so all calendar arithmetic goes through it
- [x] **T-040** Extend `ScopeType` and the `ReviewRecord` schema to accept `'due'`; confirm existing stored records still validate

## Scheduling logic

- [x] **T-050** Implement key derivation: slide `txt` for course exercises, `vocab:<term>` for vocab terms, exclusion of every type outside `REVIEWABLE_TYPES` (`imap`, `info` and the NGN types). Confirm whether concept-check (`ccq`) items appear in the review tree, since the `bash` course has ~56 of them sharing `txt: question`
- [x] **T-060** Implement the pure transition function: correct advances the box and streak and sets the due date; incorrect resets to box 0 with due the start of the next local day; multi-response exercises are correct only when every response is correct
- [x] **T-070** Implement due-date computation on top of the T-035 helper using the injected `Clock` (ADR-011), never `Date.now()`
- [x] **T-080** Implement the mastered flag (box 5 with streak of at least 2) as a derived value, not a stored field
- [x] **T-090** Implement orphan pruning: drop entries whose keys do not match the loaded Course tree, run on course load only after the course tree has loaded completely and is non-empty (never after a failed or partial load)
- [x] **T-095** Detect duplicate keys when the schedule is built (duplicates share one entry) and report each once through the telemetry bus; never throw
- [x] **T-100** Implement lazy seeding from existing `SaveData` for exercises with no schedule entry

## Update sources

- [x] **T-110** Apply the transition per answered slide in the review answer handling (`IndexPage.vue` and `ReviewSession.vue`; `ReviewSessionController` no longer exists), after each submit and before advance
- [x] **T-120** Verify draft resume continues from `currentIndex` and never reapplies an already-answered slide
- [x] **T-130** Create a schedule entry on the first main-course answer of a reviewable exercise, hooked into the first-write path of `SaveData.set` (not its early return for an existing `txt`); later re-answers must not change the schedule
- [x] **T-140** Confirm review sessions still do not write course `SaveData`

## Due review

- [x] **T-150** Implement Due pool extraction: entries with `due` on or before today, matching a live exercise, not answered today, restricted to completed scopes (review PRD §9)
- [x] **T-160** Implement Due selection: most overdue first, ties broken with the app `Rng`, default size 10, cap 20
- [x] **T-170** Wire the Due scope through the existing session pipeline, including draft persistence and `ReviewRecord` append with `scopeKey: 'due'`
- [x] **T-180** Add the Due entry to `ReviewMenu.vue` with last score, review count, and a disabled state showing the next due date when nothing is due
- [x] **T-190** Add the due-count indicator to `ReviewMenu.vue` and as a badge on the menu button and the Reviews item in `DropList.vue`, extending `reviewMenuState.ts` as needed
- [x] **T-200** Review all new learner-facing copy against the tone rule in `docs/prd.gamification.md`: "ready for another look", never "overdue" or punitive wording

## Tests

- [x] **T-210** Unit tests for the interval ladder in `src/ts/test/review/`: every box transition on correct and incorrect (incorrect is due the next local day), ladder cap, multi-response exercises, mastered flag
- [x] **T-220** Unit tests for key derivation, including vocab namespacing, excluded types (including NGN types), and duplicate-key sharing and reporting (T-095)
- [x] **T-230** Unit tests for Due selection: overdue ordering, seeded tie-breaking, 20-item cap, locked-scope exclusion, same-day-answered exclusion, empty pool
- [x] **T-240** Unit tests for lazy seeding, orphan pruning (including no pruning on a failed or partial load), and schedule persistence (Zod validation, corrupt-data fallback, draft-resume idempotence)
- [x] **T-250** Fake-clock tests for local-day boundaries, including midnight and daylight-saving transitions, with the timezone offset injected so results do not depend on the machine's timezone (ADR-001)
- [x] **T-260** Component tests for `ReviewMenu` Due states (due, none due, locked scopes) and the due-count indicator
- [x] **T-270** e2e test of a full Due review: seed `srs_<courseName>` with past due dates (nothing answered today is due today), answer correctly and incorrectly, reload, confirm due count and next-due date (keep selectors in lockstep per ADR-022)

## Docs

- [x] **T-280** Finish updating `docs/review.prd.md`: the header pointer to PRD-007 already exists, but remove the "future release" spaced-repetition non-goal (§3 and the closing list), add `scopeType: 'due'` to the storage section, and disambiguate the two `## 10` headings (User-Initiated Reviews and Exercise Types), updating references to them
- [x] **T-290** Update `docs/STATUS.md` if the project's status changes
- [x] **T-300** Append decisions made during implementation to `DEC-007.jsonl`

## Validation

- [x] **T-900** Run `make` — lint, type-check and unit tests with 0 failures
- [x] **T-910** Run `make coverage` — meets the project threshold
- [x] **T-920** Run `yarn test:e2e` against the dev server on :9000 — 0 failures
- [x] **T-930** Record a post-change snapshot with `yarn test:e2e:snapshot` and diff against the T-005 baseline using the T-004 stable differ; the only differences are the new `srs_<courseName>` key and the extended review-record schema
- [x] **T-940** Manual smoke test: complete a lesson, answer a review item wrong, then correct, reload, and confirm the Due entry and indicator reflect the scheduled dates
- [ ] **T-950** Confirm the session is on the host, then run `make pipeline` from the workspace root and resolve every open issue for this repo in `/workspace/crucible/dashboard/audit.json`
- [ ] **T-960** Update `docs/RUN.md` with the session entry, set TSK status to Done, and set the PRD status to Complete in the PRD and `REGISTRY.md`
- [ ] **T-970** Commit with a detailed message and push with `git push -u origin feat/007-spaced-review`
