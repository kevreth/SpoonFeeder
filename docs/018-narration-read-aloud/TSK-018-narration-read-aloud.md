---
title: "TSK-018: Narration Mode 4 — Read-Aloud for Adult Courses"
prd: "PRD-018-narration-read-aloud.md"
created: "2026-12-07"
status: "In Progress"
---

This epic delivers the shared layer defined in `TSK-014-narration.md` (course type, access and settings, narrator, voice packs, read-along) together with the read-aloud behaviour for `ADULT` courses. Tasks that are written once in TSK-014 are referenced here by their ID and checked off in both lists; do not implement them twice.

## Setup

- [x] **T-001** Pull the latest `main` and create branch `feat/018-narration-read-aloud`
- [x] **T-002** Re-read PRD-014 (Spoken text, Settings, Read-along), ADR-032, ADR-019, PRD-013 and the exercise components (`exerciseComponents.ts`, `InfoExercise.vue`, `ReviewSession.vue`)
- [x] **T-003** Record a baseline snapshot (the committed baseline in `cypress/replay/baselines` was used; no new snapshot was recorded) with `yarn test:e2e:snapshot` and confirm `yarn test:diff` shows no deviations before any code changes
- [ ] **T-004** Run the platform checks in order Web, Android, Linux Electron: voices exposed by `speechSynthesis` and the CSS Custom Highlight API (TSK-014 T-005, T-006, T-009); record the findings in `DEC-014.jsonl`
- [x] **T-005** Review prompts in `ReviewSession.vue` are narrated like lesson exercises (decided; recorded in `DEC-018.jsonl`)

## Shared layer (from TSK-014, done here)

- [ ] **T-010** Course type and learner settings: TSK-014 T-010, T-020, T-030, T-040, T-150 (`access`, audio on, read-along level, voice, speed, default off, course overrides, `access` never overridden)
- [ ] **T-020** Narrator, segments, inline spoken-form markers, "code" and "formula" announcements, and the on-device backend: TSK-014 T-110, T-120, T-130, T-140, T-160
- [ ] **T-030** Voice pack, clip backend with on-device fallback, on-demand download and offline cache, audio format and voice shortlist: TSK-014 T-007, T-460, T-470, T-480, T-490
- [ ] **T-040** Read-along timings, highlighter and sentence fallback: TSK-014 T-165, T-166, T-167

## Slide behaviour

- [x] **T-110** Write the spoken form of each exercise type: the stem, and the options for types that have discrete options (`mc`, `ma`, `bool`, `select`); the stem only for the others; a blank in a `gap` stem announced as "blank"; as a pure function with a table of types
- [x] **T-120** Start narration when an info slide appears and audio is on; cancel it when the learner continues or the slide changes; never advance, delay or disable Continue
- [x] **T-130** Read the exercise stem and then its options automatically when an exercise slide appears and audio is on
- [x] **T-140** On a wrong answer read the explanation (`exp`) automatically and let the learner stop it; on a correct answer speak nothing for learners who can see the screen
- [x] **T-150** For `AUDIO` access also speak the verdict and a short prompt after an answer, since the learner cannot see that feedback appeared
- [ ] **T-160** Skip code blocks, math and tables in read-along and in word-level highlighting, announcing them as "code" or "formula" unless an inline marker supplies a spoken form
- [x] **T-170** Keep narration independent of the info stage: speech starts when the slide appears and never waits for the scene
- [x] **T-180** Narrate `ReviewSession.vue` review prompts like lesson exercises: stem, options, and a stoppable explanation on a wrong answer, through the shared exercise mapping

## Presentation

- [x] **T-210** Write the narration control: play, pause, replay and stop, with accessible names and keyboard operation; stop must silence a running explanation
- [ ] **T-220** Write the settings panel for learner settings (audio on, read-along level, voice, speed, and `access`), and show the voice-pack download state with a spoken prompt for `AUDIO` learners
- [x] **T-230** Wire the narrator into `IndexPage.vue` and the mediator through the existing Pinia bridge, with no change to `handleAnswer` and `handleContinue`
- [x] **T-240** Show the read-along mark in the text card: sentence level always, word level where timings exist (sentence level done with the CSS Custom Highlight API and no marking where it is missing; word level waits for timings, TSK-014 T-165); do not rely on colour alone; honour reduced motion
- [x] **T-250** Confirm that with audio off (the default) nothing is loaded, nothing is spoken and the screen is unchanged

## Tests

- [x] **T-410** Unit tests for segment extraction from real slide text taken from the `test`, `history` and `bash` courses, covering AsciiDoc markup, lists, code, math, tables and inline markers
- [x] **T-420** Unit tests for the spoken form of every exercise type, including a `gap` blank
- [x] **T-430** Unit tests for the narration state machine against a fake backend: start on appearance, cancel on Continue, stop during an explanation, wrong versus correct answers, `AUDIO` verdict, and no backend present
- [x] **T-440** Unit tests for the settings layers: defaults, persistence, course overrides, and that `access` cannot be overridden
- [ ] **T-450** Component tests for the narration control, the settings panel and the read-along mark
- [ ] **T-460** (started: audio-on first slide and audio-off journeys pass in `cypress/e2e/narration.cy.ts`; the wrong-answer explanation and selector lockstep remain) Cypress e2e with a fake speech backend: Continue stays one click per slide, nothing auto-advances, the explanation reads only on a wrong answer, audio-off journeys are unchanged, and selectors are kept in lockstep (ADR-022)
- [x] **T-470** Guard: no audio files are committed to the repository or included in course files

## Docs

- [x] **T-510** Write `docs/ctx/CTX-004-narration.md` (TSK-014 T-510) with the segment model, inline markers, the spoken form per exercise type and the backend interface
- [x] **T-520** Update the course-creator guide for inline spoken-form markers and how read-aloud treats code and math
- [ ] **T-530** Mark PRD-018 and this list Complete, update `REGISTRY.md`, append a `RUN.md` entry, and log decisions in `DEC-018.jsonl`

## Validation

- [ ] **T-900** `yarn type-check`, `yarn lint` and `yarn circular` clean
- [ ] **T-910** `make` passes (lint, type-check, unit tests, coverage), with no stderr output
- [ ] **T-920** `make test` passes (full suite including Cypress e2e)
- [x] **T-930** Replay diff shows no deviations: `npx start-server-and-test 'quasar dev --port 9000' http://127.0.0.1:9000 'yarn test:diff'`
- [ ] **T-940** Smoke test by hand on Web, Android and Linux Electron, in that order: audio on and off, an info slide, a multiple-choice question answered wrongly and rightly, stopping an explanation, read-along at sentence and word level
- [ ] **T-945** Build the Android APK and confirm narration speaks and the voice-pack download works in the emulator
- [ ] **T-950** Confirm the session is on the host, then run `make pipeline` from `/workspace` and resolve every SpoonFeeder issue in `audit.json`
- [ ] **T-960** Commit and push the branch
