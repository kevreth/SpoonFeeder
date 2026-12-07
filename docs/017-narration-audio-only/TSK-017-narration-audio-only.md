---
title: "TSK-017: Narration Mode 3 — Audio-Only Instruction for Blind Learners"
prd: "PRD-017-narration-audio-only.md"
created: "2026-12-07"
status: "In Progress"
---

Depends on `TSK-014` and `TSK-018` (settings, narrator, voice packs, inline markers). Implement those first.

## Setup

- [ ] **T-001** Pull the latest `main` and create branch `feat/017-narration-audio-only`
- [ ] **T-002** Re-read PRD-014, PRD-018, ADR-032, `exerciseComponents.ts` and every exercise component
- [ ] **T-003** Record a baseline snapshot with `yarn test:e2e:snapshot` and confirm `yarn test:diff` shows no deviations
- [ ] **T-004** Confirm the proposed audio-only form for each exercise type with the owner, and with a blind tester if one is available

## Modes

- [ ] **T-010** Add the screen-reader / app-narrator mode learner setting, with the narrator off in screen-reader mode and the two never speaking at once
- [ ] **T-020** Audit slide, exercise and control markup for semantic text, roles and focus order (shared with TSK-014 T-050) and fix the gaps
- [ ] **T-025** (render step done in `applySpokenForms`, called from `postRender`; the course-check part and components that skip `postRender` remain) At render time, expose each `data-say` span to assistive technology with `role` and `aria-label` set to its spoken form, so a screen reader and the app narrator speak the same words; check it in the course check (T-210)
- [ ] **T-030** Build the large-region interface for app-narrator mode: large areas, keys, and a spoken position and help control

## Audio-only forms

- [ ] **T-110** `info`, `bool` and `mc`: spoken, large regions and number keys
- [ ] **T-120** `ma` and `select`: toggling with a confirm region
- [ ] **T-130** `gap`: keyboard entry with each character spoken back, a choice fallback, and the blank's spoken form
- [ ] **T-140** `sort`: pick items into position with the current order read back
- [ ] **T-150** `vocab`: pair terms and definitions with spoken confirmation
- [ ] **T-160** `imap` and `label`: a course-supplied description per region, asked as a choice among descriptions; add and document the description field
- [ ] **T-170** Language courses: convert reading and writing modules to audio-only forms

## Course check

- [ ] **T-210** Write the check: fail for an exercise type with no audio form, an unmarked math, code or table, or an image exercise without region descriptions
- [ ] **T-220** Run the check on every course in report mode and record the results in a report
- [ ] **T-230** Retrofit every existing course until the report is empty (inline markers, descriptions); this is the largest task and is tracked per course
- [ ] **T-240** Switch the check to fail the build once every course passes

## Tests

- [ ] **T-410** Unit tests for the check and each failure it reports
- [ ] **T-420** Unit tests for the audio-only mapping of every exercise type
- [ ] **T-430** Component tests with a fake narrator for the large-region interface and keyboard operation
- [ ] **T-440** Cypress e2e: a lesson of each course type completes with the display covered in both modes; selectors kept in lockstep (ADR-022)

## Course validation

- [ ] **T-300** Add the rule to the PRD-022 validator (CTX-006) instead of writing a separate check: `spoken-forms` and `region-descriptions`

## Docs

- [ ] **T-510** Document the audio-only forms, the required spoken forms and the region descriptions in the course-creator guide, with wording that does not overstate accessibility
- [ ] **T-520** Mark PRD-017 and this list Complete, update `REGISTRY.md`, append a `RUN.md` entry, and log decisions in `DEC-017.jsonl`

## Validation

- [ ] **T-900** `yarn type-check`, `yarn lint` and `yarn circular` clean
- [ ] **T-910** `make` passes with no stderr output
- [ ] **T-920** `make test` passes
- [ ] **T-930** Replay diff shows no deviations
- [ ] **T-940** Smoke test by hand with the display covered, with a screen reader and with the app narrator
- [ ] **T-950** Confirm the session is on the host, run `make pipeline` from `/workspace`, resolve every SpoonFeeder issue in `audit.json`
- [ ] **T-960** Commit and push the branch
