---
title: "TSK-011: Diagram Label Exercise (`label`)"
prd: "PRD-011-label-exercise.md"
created: "2026-12-05"
status: "TODO"
---

## Setup

- [ ] **T-001** Confirm PRD-010 is Complete and its overlay renderer is merged; set PRD-011 and its registry row to Active
- [x] **T-002** Resolve the PRD's open questions with the owner (answer shape, review inclusion, pool shuffling, CTX-002 update) and update the PRD; record each answer in `DEC-011.jsonl` (resolved 2026-12-05)
- [ ] **T-003** Pull the latest `main` and create branch `feat/011-label-exercise`
- [ ] **T-004** Read `GapExercise.vue` (how it handles drop on an occupied slot, click-to-place, the remaining counter and feedback summary), the "Adding a New Exercise Type" steps in `CLAUDE.md`, and review PRD §10
- [ ] **T-005** Record a baseline snapshot with `yarn test:e2e:snapshot` and confirm `yarn test:diff` shows no deviations before any code changes

## Slide model

- [ ] **T-010** Create `slideTypeLabel.ts` in `src/ts/main/slidetype/types/label/`: parse `txt`, `img`, `map`, `ans` and `distractors`
- [ ] **T-015** Add the optional `distractors` field to `SlideInterface`
- [ ] **T-020** Create `factoryLabel.ts` with `super('label')` and `Evaluate.GAP` and `Result.CORRELATED`
- [ ] **T-030** Add validation: overlay region ids are exactly `1..N` with `N` equal to the length of `ans`, a distractor never equals an `ans` entry, and repeated labels in `ans` are allowed as in `gap`; map region `k` to `ans[k-1]` by id, not by file order
- [ ] **T-040** Register the type in `slideFactory.ts` and the `slidetype/index.ts` barrel, and add the matching visitor method in `adocVisitor.ts` if the other types require it

## Component

- [ ] **T-110** Create `LabelExercise.vue` in `src/vue/components/exercise/`, reusing the overlay renderer from PRD-010, and map `label` to it in `exerciseComponents.ts`
- [ ] **T-120** Render the label pool across the top, wrapping on narrow screens, and draw each blank with an opaque background over the diagram
- [ ] **T-125** Order the label pool by the course-wide `RANDOM` setting: shuffled when it is on, otherwise `ans` order followed by `distractors`
- [ ] **T-130** Implement drag-and-drop placement with `vue-draggable-plus`: one label per blank, move between blanks, return to the pool
- [ ] **T-140** Implement click-to-place as a non-drag path
- [ ] **T-150** Enforce a minimum touch size for blanks on small screens without moving their position
- [ ] **T-160** Show per-blank correct and incorrect feedback, the remaining counter and the summary, following `GapExercise.vue`
- [ ] **T-170** Restore the answer after reload through the `restored` prop
- [ ] **T-180** Add stable `data-cy` selectors for the pool, blanks and feedback

## Review integration

- [ ] **T-210** Add `label` to `REVIEWABLE_TYPES` in `src/ts/main/review/reviewTypes.ts`
- [ ] **T-220** Verify review sessions, draft serialization and restore, schedule keys (`scheduleKeys.ts`) and the mastery view all handle a `label` slide, with scoring as for other multi-response types; if the review renderer cannot handle it, remove `label` from `REVIEWABLE_TYPES` and record the reason in `DEC-011.jsonl`
- [ ] **T-230** Update the exercise-type table in `docs/review.prd.md` §10

## Content and docs

- [ ] **T-310** Add a working `label` example to the `test` course, with its diagram and overlay
- [ ] **T-320** Document the type in the course template and `src/courses/template/schema.yml`

## Tests

- [ ] **T-410** Unit tests for the slide model and validation: field parsing including `distractors`, region ids exactly `1..N`, region count versus `ans`, a distractor equal to an `ans` entry, and reordered regions still scoring correctly
- [ ] **T-420** Unit tests for evaluation: all correct, one wrong, a distractor placed, blanks left empty
- [ ] **T-430** Component tests for placement: drag, click-to-place, swap or return, the counter, restore after reload, and rendering with SVG and raster diagrams at several widths
- [ ] **T-440** Review and spaced-review tests: eligibility, scoring, draft round-trip and key stability
- [ ] **T-450** Cypress e2e: a full `label` answer in the `test` course, with selectors kept in lockstep (ADR-022)

## Docs

- [ ] **T-510** Mark PRD-011 and this task list Complete, update `REGISTRY.md`, append a `RUN.md` entry, and log decisions in `DEC-011.jsonl`

## Validation

- [ ] **T-900** `yarn type-check`, `yarn lint` and `yarn circular` clean
- [ ] **T-910** `make` passes (lint, type-check, unit tests, coverage), with no stderr output
- [ ] **T-920** `make test` passes (full suite including Cypress e2e)
- [ ] **T-930** Replay diff shows no deviations other than the new `test`-course exercise: `npx start-server-and-test 'quasar dev --port 9000' http://127.0.0.1:9000 'yarn test:diff'`; re-record the baseline if that exercise legitimately changes it
- [ ] **T-940** Smoke test: place labels by dragging and by clicking, submit correct and incorrect answers, reload, and confirm restore; try a narrow viewport
- [ ] **T-950** Confirm the session is on the host, then run `make pipeline` from `/workspace` and resolve every SpoonFeeder issue in `audit.json`
- [ ] **T-960** Commit and push the branch
