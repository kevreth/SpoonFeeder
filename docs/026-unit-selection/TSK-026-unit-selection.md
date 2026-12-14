---
title: "TSK-026: Unit Selection"
prd: "PRD-026-unit-selection.md"
created: "2026-12-14"
status: "TODO"
---

## Protect existing data (before any code change)

- [ ] **T-001** With the current build, capture saved data as fixtures: fresh, mid-lesson, answered but not continued, after a lesson review, after Delete, after Restart, finished
- [ ] **T-002** Record a replay baseline with `yarn test:e2e:snapshot`
- [ ] **T-003** Write tests of today's resume position for each fixture
- [ ] **T-004** Write a failing test for the repeated-text loop

## Position

- [ ] **T-010** One pure function for the current position: answer list, stored position and slides in, slide out
- [ ] **T-011** Schema and storage for `position_<course>`; a bad value is ignored
- [ ] **T-012** Use the function everywhere position is derived: `slideDispatcher`, `slideDispatcher2`, `currentSlide`, `SpoonyChat`, `restoredFloor`, the quiz invariants
- [ ] **T-013** Fill each slide from its own record, not from the last one
- [ ] **T-014** Continue skips finished slides; the end screen needs none unfinished

## Order assumptions

- [ ] **T-020** Unlock review by finished slides; advance highest-reached only through an unbroken run
- [ ] **T-021** Show review prompts when a lesson or unit becomes finished
- [ ] **T-022** Restart removes only its section and moves the position; update its warning text
- [ ] **T-023** Delete rewrites the position so the learner's place is kept

## Unit list

- [ ] **T-030** Units menu item and list with progress, keyboard and screen reader usable
- [ ] **T-031** Choosing a unit, per the table in the PRD
- [ ] **T-032** Open the list when only earlier units are unfinished
- [ ] **T-033** Strings in `en-US` and `zh-CN`
- [ ] **T-034** Check trail, info stage, narration and navigation bar after a jump

## Validation

- [ ] **T-090** `make` passes
- [ ] **T-091** All fixtures from T-001 resume as before, with the answer list unchanged
- [ ] **T-092** The current `main` build resumes from data written by this one
- [ ] **T-093** Replay snapshot differs from the baseline only by the new key
- [ ] **T-094** E2E specs pass, including choosing units
- [ ] **T-095** `make pipeline` from `/workspace`; no open SpoonFeeder issues
