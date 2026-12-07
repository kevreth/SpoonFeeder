---
title: "TSK-015: Narration Mode 1 — Pre-Literate Child Word Courses"
prd: "PRD-015-narration-child-words.md"
created: "2026-12-07"
status: "In Progress"
---

Depends on the course type, settings, narrator and voice-pack tasks in `TSK-014` and `TSK-018`; implement those first.

## Setup

- [ ] **T-001** Pull the latest `main` and create branch `feat/015-narration-child-words`
- [ ] **T-002** Re-read PRD-014, ADR-032, the `mc` exercise component, the `svg=` option handling in the `test` course, and `InfoExercise.vue`
- [ ] **T-003** Record a baseline snapshot with `yarn test:e2e:snapshot` and confirm `yarn test:diff` shows no deviations

## Load checks

- [x] **T-010** In a `CHILD` course, accept only `info` and `mc` slides and fail with a located error otherwise
- [x] **T-020** In a `CHILD` course, require every `mc` option and every info picture to be an `svg=` reference and fail on a text option

## Display

- [ ] **T-110** Do not render the text card in a `CHILD` course; pass `txt` to the narrator
- [ ] **T-120** Render an info slide as one picture across the whole screen area
- [ ] **T-130** Render an `mc` slide as large picture options across the whole screen area, with no stem
- [ ] **T-140** Make Continue an icon and every tap target large, in portrait and landscape
- [ ] **T-150** Repeat the spoken prompt by tapping the picture or an icon
- [ ] **T-160** Wrong answer: replay the prompt and mark the right picture; correct answer: a short confirmation sound from the voice pack

## Navigation

- [ ] **T-210** Hide the toolbar and menus in a `CHILD` course
- [ ] **T-220** Add a corner icon that leaves the lesson only after a press-and-hold of about two seconds

## Audio

- [ ] **T-310** Bundle the default voice pack into `CHILD` builds as files separate from the course files (ADR-032), and keep on-device speech as the fallback

## Tests

- [ ] **T-410** Unit tests for the load checks and the course-type display decisions
- [ ] **T-420** Component tests for the full-screen layouts, the repeat control and the press-and-hold exit
- [ ] **T-430** Cypress e2e with a fake speech backend: a `CHILD` journey finishes with no text on screen, the `test` course journey is unchanged, selectors kept in lockstep (ADR-022)

## Course validation

- [x] **T-300** Add the rule to the PRD-022 validator (CTX-006) instead of writing a separate check: `child-types`: a `CHILD` course uses only `info` and `mc`

## Docs

- [ ] **T-510** Add a `CHILD` course example and the display rules to the course template and the course-creator guide
- [ ] **T-520** Mark PRD-015 and this list Complete, update `REGISTRY.md`, append a `RUN.md` entry, and log decisions in `DEC-015.jsonl`

## Validation

- [ ] **T-900** `yarn type-check`, `yarn lint` and `yarn circular` clean
- [ ] **T-910** `make` passes with no stderr output
- [ ] **T-920** `make test` passes
- [ ] **T-930** Replay diff shows no deviations
- [ ] **T-940** Smoke test by hand on a phone in both orientations: picture legibility, tap-target size, the exit hold
- [ ] **T-950** Confirm the session is on the host, run `make pipeline` from `/workspace`, resolve every SpoonFeeder issue in `audit.json`
- [ ] **T-960** Commit and push the branch
