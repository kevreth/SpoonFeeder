---
title: "TSK-019: Access Mode 5 — Visual-Only Instruction for Deaf Learners"
prd: "PRD-019-access-visual.md"
created: "2026-12-07"
status: "In Progress"
---

Depends on the `access` setting in `TSK-014` and the `skill` field and progress rules in `TSK-016`.

## Setup

- [ ] **T-001** Pull the latest `main` and create branch `feat/019-access-visual`
- [ ] **T-002** Re-read PRD-014 (Settings), PRD-016, ADR-032 and the feedback components
- [ ] **T-003** Record a baseline snapshot with `yarn test:e2e:snapshot` and confirm `yarn test:diff` shows no deviations

## Behaviour

- [x] **T-010** Hide narration and voice-pack controls when `access` is `VISUAL`
- [x] **T-020** Never play, offer or download audio for a `VISUAL` learner
- [ ] **T-030** (answer feedback is already visible and chimes are muted; no full audit of other cues) Give every sound cue (correct, wrong, prompts) a visible equivalent
- [ ] **T-040** (waits for TSK-016 module skipping) Skip `listening` and `speaking` modules for `VISUAL` (TSK-016 T-210) and exclude them from totals (TSK-016 T-230)
- [x] **T-050** Confirm no course can override `access`

## Tests

- [ ] **T-410** Unit tests for the `VISUAL` rules: no audio, skipped modules, totals, no override
- [ ] **T-420** A scan test that feedback components and controls carry a visible equivalent to any sound
- [ ] **T-430** Cypress e2e: a `LANGUAGE` journey in `VISUAL` access completes with no listening or speaking module and no audio request; other journeys unchanged

## Docs

- [ ] **T-510** Document the `VISUAL` rules and the known gaps (sign-language support) in the course-creator guide, with wording that does not overstate accessibility
- [ ] **T-520** Mark PRD-019 and this list Complete, update `REGISTRY.md`, append a `RUN.md` entry, and log decisions in `DEC-019.jsonl`

## Validation

- [ ] **T-900** `yarn type-check`, `yarn lint` and `yarn circular` clean
- [ ] **T-910** `make` passes with no stderr output
- [ ] **T-920** `make test` passes
- [ ] **T-930** Replay diff shows no deviations
- [ ] **T-940** Smoke test by hand with sound muted: a lesson in each course type that applies
- [ ] **T-950** Confirm the session is on the host, run `make pipeline` from `/workspace`, resolve every SpoonFeeder issue in `audit.json`
- [ ] **T-960** Commit and push the branch
