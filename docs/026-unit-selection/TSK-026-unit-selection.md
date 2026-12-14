---
title: "TSK-026: Unit Selection"
prd: "PRD-026-unit-selection.md"
created: "2026-12-14"
status: "In Progress"
---

## Protect existing data (before any code change)

- [x] **T-001** With the current build, capture saved data as fixtures: fresh, mid-lesson, answered but not continued, after a lesson review, after Delete, after Restart, finished
- [x] **T-002** Record a replay baseline with `yarn test:e2e:snapshot`
- [x] **T-003** Write tests of today's resume position for each fixture
- [x] **T-004** Write a failing test for the repeated-text loop

## Position

- [x] **T-010** One pure function for the current position: answer list, stored position and slides in, slide out
- [x] **T-011** Schema and storage for `position_<course>`; a bad value is ignored
- [x] **T-012** Use the function everywhere position is derived: `slideDispatcher`, `slideDispatcher2`, `currentSlide`, `SpoonyChat`, `restoredFloor`, the quiz invariants
- [x] **T-013** Fill each slide from its own record, not from the last one
- [x] **T-014** Continue skips finished slides; the end screen needs none unfinished

## Order assumptions

- [x] **T-020** Unlock review by finished slides; advance highest-reached only through an unbroken run
- [x] **T-021** Show review prompts when a lesson or unit becomes finished
- [x] **T-022** Restart removes only its section and moves the position; update its warning text
- [x] **T-023** Delete rewrites the position so the learner's place is kept

## Unit list

- [x] **T-030** Units menu item and list with progress, keyboard and screen reader usable
- [x] **T-031** Choosing a unit, per the table in the PRD
- [x] **T-032** Open the list when only earlier units are unfinished
- [x] **T-033** Strings in `en-US` and `zh-CN`
- [x] **T-034** Check trail, info stage, narration and navigation bar after a jump

## Validation

- [x] **T-090** `make` passes
- [x] **T-091** All fixtures from T-001 resume as before, with the answer list unchanged
- [x] **T-092** The current `main` build resumes from data written by this one
- [x] **T-093** Replay snapshot differs from the baseline only by the new key
- [x] **T-094** E2E specs pass, including choosing units
- [ ] **T-095** `make pipeline` from `/workspace`; no open SpoonFeeder issues
