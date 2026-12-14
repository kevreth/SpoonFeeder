---
title: "TSK-024: Test Coverage"
prd: "PRD-024-test-coverage.md"
created: "2026-12-14"
status: "In Progress"
---

## Setup

- [x] **T-001** Branch `feat/024-test-coverage`

## Measurement

- [x] **T-010** Add `coverage.include` and `coverage.exclude` to `vitest.config.ts`
- [x] **T-020** Run `make`; note the all-source lines and branches baseline

## Exercise component tests

- [x] **T-100** `ChoiceExercise` (with a `q-btn` stub that emits clicks, reusable by later tests)
- [x] **T-110** `SelectExercise`
- [x] **T-120** `SortExercise`
- [x] **T-130** `GapExercise`
- [x] **T-140** `BinsExercise`
- [x] **T-150** `MatrixSingleExercise`
- [x] **T-160** `MatrixMultiExercise`
- [x] **T-170** `ClozeTextExercise`
- [x] **T-180** `ClozeTableExercise`
- [x] **T-190** `BowtieLayout`

## Resume

- [x] **T-200** Unit tests for `showSlides` in `quiz/slideDispatcher.ts`
- [x] **T-210** E2E spec: reload before and after Continue

## Floors

- [x] **T-300** Set `coverage.thresholds` (lines, branches) in `vitest.config.ts`
- [x] **T-310** Set `quality.coverage.threshold` in `package.json` to the lines floor and update its comment
- [x] **T-320** Confirm `make` fails with a floor temporarily set above the measured value, then restore it

## Validation

- [x] **T-900** `make` — 0 failures, floors met
- [x] **T-910** Coverage: each of the ten components at least 85% lines, `slideDispatcher.ts` at least 90%, all source at least 75%
- [x] **T-920** `yarn test:e2e` — 0 failures
- [ ] **T-930** `make pipeline` from `/workspace`; no open SpoonFeeder issues
