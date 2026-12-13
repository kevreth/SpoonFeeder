---
title: "TSK-024: Test Coverage"
prd: "PRD-024-test-coverage.md"
created: "2026-12-14"
status: "TODO"
---

## Setup

- [ ] **T-001** Branch `feat/024-test-coverage`

## Measurement

- [ ] **T-010** Add `coverage.include` and `coverage.exclude` to `vitest.config.ts`
- [ ] **T-020** Run `make`; note the all-source lines and branches baseline

## Exercise component tests

- [ ] **T-100** `ChoiceExercise` (with a `q-btn` stub that emits clicks, reusable by later tests)
- [ ] **T-110** `SelectExercise`
- [ ] **T-120** `SortExercise`
- [ ] **T-130** `GapExercise`
- [ ] **T-140** `BinsExercise`
- [ ] **T-150** `MatrixSingleExercise`
- [ ] **T-160** `MatrixMultiExercise`
- [ ] **T-170** `ClozeTextExercise`
- [ ] **T-180** `ClozeTableExercise`
- [ ] **T-190** `BowtieLayout`

## Resume

- [ ] **T-200** Unit tests for `showSlides` in `quiz/slideDispatcher.ts`
- [ ] **T-210** E2E spec: reload before and after Continue

## Floors

- [ ] **T-300** Set `coverage.thresholds` (lines, branches) in `vitest.config.ts`
- [ ] **T-310** Set `quality.coverage.threshold` in `package.json` to the lines floor and update its comment
- [ ] **T-320** Confirm `make` fails with a floor temporarily set above the measured value, then restore it

## Validation

- [ ] **T-900** `make` — 0 failures, floors met
- [ ] **T-910** Coverage: each of the ten components at least 85% lines, `slideDispatcher.ts` at least 90%, all source at least 75%
- [ ] **T-920** `yarn test:e2e` — 0 failures
- [ ] **T-930** `make pipeline` from `/workspace`; no open SpoonFeeder issues
