---
title: "TSK-009: Mastery View — Per-Lesson and Per-Unit Progress in the Review Menu"
prd: "PRD-009-mastery-view.md"
created: "2026-12-01"
status: "TODO"
---

## Setup

- [ ] **T-001** Resolve the PRD's Open Questions with the owner (module wording, bucket thresholds, locked-scope display) and update the PRD
- [ ] **T-002** Pull the latest `main` and create branch `feat/009-mastery-view`
- [ ] **T-003** Re-read ADR-027, review PRD §9, §10A.1 and §14.4, and `docs/prd.gamification.md` to confirm constraints
- [ ] **T-004** Record a baseline snapshot with `yarn test:e2e:snapshot` and confirm it matches the stored baseline (ADR-015) before any code changes

## Scope membership

- [ ] **T-010** Confirm which `extractPool` call (focused or cumulative) returns exactly a lesson's, a unit's and the course's own items; record the finding in `DEC-009.jsonl`
- [ ] **T-020** Confirm unit and course rollups equal the union of their lessons' items and that vocab terms and duplicate keys are handled by the existing `buildKeyIndex`

## Mastery computation

- [ ] **T-110** Add the bucket thresholds next to the ladder constants in `scheduleLadder.ts`
- [ ] **T-120** Create `src/ts/main/review/masteryView.ts` with pure `bucketFor` and `computeMastery`, using the injected clock and timezone offset
- [ ] **T-130** Compute per-scope `due` with the same predicate as `computeDuePool`; reuse it rather than duplicating it
- [ ] **T-140** Add `getMasteryByScope()` and a subscription hook to `scheduleService.ts`, refreshed on the same trigger as `subscribeDue` and on menu open; memoise on the schedule object
- [ ] **T-150** Export the new API from `review/index.ts`

## Presentation

- [ ] **T-210** Build `MasteryBar.vue`: four segments, text line, `aria-label`, no reliance on colour alone, zero-item and all-not-started cases
- [ ] **T-220** Add bars and text to unlocked lesson, unit and course rows in `ReviewMenu.vue`; leave locked rows unchanged
- [ ] **T-230** Show the per-scope "ready for another look" count and confirm the course row matches the Due badge
- [ ] **T-240** Add `data-cy` selectors for every new element
- [ ] **T-250** Review all new copy against `docs/prd.gamification.md`

## Tests

- [ ] **T-310** Unit tests for `bucketFor` at every box boundary and for missing entries
- [ ] **T-320** Unit tests for `computeMastery` (sums, rollups, vocab, duplicates, orphans, per-scope due, zero-item scopes, clock and offset injection)
- [ ] **T-330** Equivalence test: course-scope `due` equals `computeDueState().dueCount`
- [ ] **T-340** Component tests for `MasteryBar` and `ReviewMenu`
- [ ] **T-350** Cypress e2e: counts change after answers and a review; locked rows show no bar

## Docs

- [ ] **T-410** Update `docs/review.prd.md` §14.5 (History Display) to describe the mastery summary
- [ ] **T-420** Mark PRD-009 and this task list Complete, update `REGISTRY.md`, append a `RUN.md` entry, and log decisions in `DEC-009.jsonl`

## Validation

- [ ] **T-900** `yarn type-check`, `yarn lint` and `yarn circular` clean
- [ ] **T-910** `make` passes (lint, type-check, unit tests, coverage)
- [ ] **T-920** `yarn test:e2e` passes
- [ ] **T-930** `yarn test:e2e:snapshot` matches the baseline with no deviations (no stored data changed)
- [ ] **T-940** Manual smoke test: complete a lesson, answer some reviews, open the menu, confirm bars, text and due counts
- [ ] **T-950** Run `make pipeline` from the workspace root and resolve every SpoonFeeder issue in `audit.json`
- [ ] **T-960** Commit and push the branch
