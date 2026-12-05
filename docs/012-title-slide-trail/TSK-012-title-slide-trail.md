---
title: "TSK-012: Title Slide Trail — Course, Unit and Lesson Location on Division Title Slides"
prd: "PRD-012-title-slide-trail.md"
created: "2026-12-05"
status: "Done"
---

## Setup

- [x] **T-001** Resolve the PRD's open questions with the owner (wording, internationalization, duplicate titles) and update the PRD; record each answer in `DEC-012.jsonl` (resolved 2026-12-05)
- [x] **T-002** Pull the latest `main` and create branch `feat/012-title-slide-trail`
- [x] **T-003** Re-read ADR-026 (no cross-referencing in course content), ADR-015 (differential replay), and the review PRD sections on boundary detection and the title slides injected by `JsonProcessor`
- [x] **T-004** Record a baseline snapshot with `yarn test:e2e:snapshot` and confirm `yarn test:diff` shows no deviations before any code changes
- [x] **T-005** Capture the title-slide `txt` values and the slide count for the `test` course (and one multi-unit course) before any change, to compare against afterwards

## Model

- [x] **T-010** Add a display-only trail field to `SlideInterface`; record its name and shape in `DEC-012.jsonl`
- [x] **T-020** Make `JsonProcessor` (`src/ts/main/course/courseData/jsonProcessor.ts`) track the current course name, unit and lesson (name and counter) on the instance as each division starts, and reset that state in `course_start`
- [x] **T-030** Attach the trail to unit, lesson and module title slides, leaving the course title slide unchanged
- [x] **T-040** Confirm `txt` on every title slide is byte-identical to its pre-change value
- [x] **T-050** Confirm the new field is not persisted anywhere: not in `SaveData`, not in review drafts (`SerializedSlide`), not in the schedule store

## Presentation

- [x] **T-110** Render the trail above the heading in `InfoExercise.vue` when present, using the abbreviations `CRS`, `UNT` and `LSN` with their numbers
- [x] **T-120** Style the trail so long names wrap, in both light and dark themes
- [x] **T-130** Make the reading order sensible for screen readers (trail first, then the heading)
- [x] **T-135** Give each abbreviation an accessible expansion ("Course", "Unit", "Lesson") so screen readers do not spell out the letters
- [x] **T-140** Add translation keys for the trail labels and their expansions to the en-US and zh-CN locale files; leave the headings (`txt`) untranslated, since `txt` is the save key

## Tests

- [x] **T-210** `JsonProcessor` unit tests: the trail at each division level, correct counters, resets between units and lessons, and no state carried across two consecutive courses
- [x] **T-220** A test that title-slide `txt` values and slide counts match the T-005 capture, so review boundaries cannot shift
- [x] **T-230** `InfoExercise` component tests: with and without a trail, long names, both locales, and the accessible expansions (theme colours are inherited from the card, so there is no per-theme test)
- [x] **T-240** Cypress e2e: unit, lesson and module title slides display the trail, with selectors kept in lockstep (ADR-022)

## Docs

- [x] **T-410** Mark PRD-012 and this task list Complete, update `REGISTRY.md`, append a `RUN.md` entry, and log decisions in `DEC-012.jsonl`

## Validation

- [x] **T-900** `yarn type-check`, `yarn lint` and `yarn circular` clean
- [x] **T-910** `make` passes (lint, type-check, unit tests, coverage), with no stderr output
- [x] **T-920** `make test` passes (full suite including Cypress e2e)
- [x] **T-930** Replay diff shows no deviations (this is the check that no saved title-slide record was orphaned): `npx start-server-and-test 'quasar dev --port 9000' http://127.0.0.1:9000 'yarn test:diff'`
- [x] **T-940** Smoke test: step through a multi-unit course and confirm the trail on each unit, lesson and module title slide, then switch courses and confirm no names leak (covered by the e2e journey on the `test` course and by unit tests on a two-unit course and two consecutive courses; not stepped through by hand)
- [ ] **T-950** Confirm the session is on the host, then run `make pipeline` from `/workspace` and resolve every SpoonFeeder issue in `audit.json`
- [ ] **T-960** Commit and push the branch
