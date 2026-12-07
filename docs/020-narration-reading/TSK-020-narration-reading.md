---
title: "TSK-020: Narration Mode 6 — Reading Courses for Children"
prd: "PRD-020-narration-reading.md"
created: "2026-12-07"
status: "In Progress"
---

Depends on the course type, settings, narrator, voice-pack and read-along tasks in `TSK-014` and `TSK-018`; implement those first.

## Setup

- [ ] **T-001** Pull the latest `main` and create branch `feat/020-narration-reading`
- [ ] **T-002** Re-read PRD-014 (Read-along), ADR-032, and the `mc`, `bool` and `gap` exercise components
- [ ] **T-003** Record a baseline snapshot with `yarn test:e2e:snapshot` and confirm `yarn test:diff` shows no deviations

## Load checks

- [x] **T-010** In a `READING` course accept only `info`, `mc`, `bool` and `gap` slides and fail with a located error otherwise
- [ ] **T-020** Allow `syllable` read-along in a course only when the course declares it

## Display

- [ ] **T-110** Large text with wide spacing, with every word a tap target, for `READING` courses
- [ ] **T-120** Default read-along to `WORD` for `READING`, overridable by the learner but never changing `access`
- [ ] **T-130** Tapping a word plays its clip from the voice pack, or on-device speech if the pack is absent
- [ ] **T-140** Support `svg=` pictures on info slides and `mc` options in `READING` courses
- [ ] **T-150** Make navigation independent of reading (an icon for Continue) and tap targets large, in both orientations

## Audio

- [ ] **T-310** Bundle the default voice pack into `READING` builds as separate files (ADR-032), with word timings from the manifest
- [ ] **T-320** Spot-check syllable timings for a course before it enables `syllable`, and document how

## Tests

- [ ] **T-410** Unit tests for the load checks and the read-along default and override rules
- [ ] **T-420** Component tests for large text, word tap, and the read-along mark at word and syllable level against a fake backend
- [ ] **T-430** Cypress e2e with a fake speech backend: a `READING` journey completes, word tap speaks, the `test` course journey is unchanged, selectors kept in lockstep (ADR-022)

## Course validation

- [x] **T-300** Add the rule to the PRD-022 validator (CTX-006) instead of writing a separate check: `reading-types`: a `READING` course uses only `info`, `mc`, `bool` and `gap`

## Docs

- [ ] **T-510** Add a `READING` course example and the display and syllable rules to the course template and the course-creator guide
- [ ] **T-520** Mark PRD-020 and this list Complete, update `REGISTRY.md`, append a `RUN.md` entry, and log decisions in `DEC-020.jsonl`

## Validation

- [ ] **T-900** `yarn type-check`, `yarn lint` and `yarn circular` clean
- [ ] **T-910** `make` passes with no stderr output
- [ ] **T-920** `make test` passes
- [ ] **T-930** Replay diff shows no deviations
- [ ] **T-940** Smoke test by hand on a phone in both orientations: text size, spacing, word tap
- [ ] **T-950** Confirm the session is on the host, run `make pipeline` from `/workspace`, resolve every SpoonFeeder issue in `audit.json`
- [ ] **T-960** Commit and push the branch
