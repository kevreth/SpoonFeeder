---
title: "TSK-012: Title Slide Trail — Course, Unit and Lesson Location on Division Title Slides"
prd: "PRD-012-title-slide-trail.md"
created: "2026-12-05"
status: "TODO"
---

## Setup

- [x] **T-001** Resolve the PRD's open questions with the owner (wording, internationalization, duplicate titles) and update the PRD; record each answer in `DEC-012.jsonl` (resolved 2026-12-05)
- [ ] **T-002** Pull the latest `main` and create branch `feat/012-title-slide-trail`
- [ ] **T-003** Re-read ADR-026 (no cross-referencing in course content), ADR-015 (differential replay), and the review PRD sections on boundary detection and the title slides injected by `JsonProcessor`
- [ ] **T-004** Record a baseline snapshot with `yarn test:e2e:snapshot` and confirm `yarn test:diff` shows no deviations before any code changes
- [ ] **T-005** Capture the title-slide `txt` values and the slide count for the `test` course (and one multi-unit course) before any change, to compare against afterwards

## Model

- [ ] **T-010** Add a display-only trail field to `SlideInterface`; record its name and shape in `DEC-012.jsonl`
- [ ] **T-020** Make `JsonProcessor` (`src/ts/main/course/courseData/jsonProcessor.ts`) track the current course name, unit and lesson (name and counter) on the instance as each division starts, and reset that state in `course_start`
- [ ] **T-030** Attach the trail to unit, lesson and module title slides, leaving the course title slide unchanged
- [ ] **T-040** Confirm `txt` on every title slide is byte-identical to its pre-change value
- [ ] **T-050** Confirm the new field is not persisted anywhere: not in `SaveData`, not in review drafts (`SerializedSlide`), not in the schedule store

## Presentation

- [ ] **T-110** Render the trail above the heading in `InfoExercise.vue` when present, using the abbreviations `CRS`, `UNT` and `LSN` with their numbers
- [ ] **T-120** Style the trail so long names wrap, in both light and dark themes
- [ ] **T-130** Make the reading order sensible for screen readers (trail first, then the heading)
- [ ] **T-135** Give each abbreviation an accessible expansion ("Course", "Unit", "Lesson") so screen readers do not spell out the letters
- [ ] **T-140** Add translation keys for the trail labels and their expansions to the en-US and zh-CN locale files; leave the headings (`txt`) untranslated, since `txt` is the save key

## Tests

- [ ] **T-210** `JsonProcessor` unit tests: the trail at each division level, correct counters, resets between units and lessons, and no state carried across two consecutive courses
- [ ] **T-220** A test that title-slide `txt` values and slide counts match the T-005 capture, so review boundaries cannot shift
- [ ] **T-230** `InfoExercise` component tests: with and without a trail, long names, both themes, both locales, and the accessible expansions
- [ ] **T-240** Cypress e2e: unit, lesson and module title slides display the trail, with selectors kept in lockstep (ADR-022)

## Docs

- [ ] **T-410** Mark PRD-012 and this task list Complete, update `REGISTRY.md`, append a `RUN.md` entry, and log decisions in `DEC-012.jsonl`

## Validation

- [ ] **T-900** `yarn type-check`, `yarn lint` and `yarn circular` clean
- [ ] **T-910** `make` passes (lint, type-check, unit tests, coverage), with no stderr output
- [ ] **T-920** `make test` passes (full suite including Cypress e2e)
- [ ] **T-930** Replay diff shows no deviations (this is the check that no saved title-slide record was orphaned): `npx start-server-and-test 'quasar dev --port 9000' http://127.0.0.1:9000 'yarn test:diff'`
- [ ] **T-940** Smoke test: step through a multi-unit course and confirm the trail on each unit, lesson and module title slide, then switch courses and confirm no names leak
- [ ] **T-950** Confirm the session is on the host, then run `make pipeline` from `/workspace` and resolve every SpoonFeeder issue in `audit.json`
- [ ] **T-960** Commit and push the branch
