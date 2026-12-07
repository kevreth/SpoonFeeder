---
title: "TSK-016: Narration Mode 2 — Second-Language Learners"
prd: "PRD-016-narration-language.md"
created: "2026-12-07"
status: "In Progress"
---

Depends on the course type, settings, narrator, voice-pack and read-along tasks in `TSK-014` and `TSK-018`; implement those first.

## Setup

- [ ] **T-001** Pull the latest `main` and create branch `feat/016-narration-language`
- [ ] **T-002** Re-read PRD-014, ADR-032, PRD-017 and PRD-019
- [ ] **T-003** Record a baseline snapshot with `yarn test:e2e:snapshot` and confirm `yarn test:diff` shows no deviations

## Schema

- [ ] **T-010** Add `native` to `SlideInterface` and `setProperties` for instructional slides, with `txt` unchanged as the save key; carry it through `jsonProcessor.ts`
- [ ] **T-020** Add the required `skill` field to modules in `LANGUAGE` courses and fail at load time on a missing or unknown value, naming the course and module
- [ ] **T-030** Document `native` and `skill` in `src/courses/template/schema.yml` and the template

## Instruction language and voices

- [ ] **T-110** Add the `instruction` learner setting (`IMMERSION | NATIVE`), persisted locally, default `IMMERSION`
- [ ] **T-120** Show and speak `native` when the setting is `NATIVE` and the slide has one, otherwise `txt`; read-along follows the displayed text
- [ ] **T-130** Add inline language tags for target-language spans, and a language tag on every segment
- [ ] **T-140** Choose the voice per language tag, with on-device speech in the same language as fallback
- [ ] **T-150** Shortlist English and Spanish voices and check each licence (TSK-014 T-007)

## Skills and progress

- [ ] **T-210** Skip listening and speaking modules for `VISUAL` access and keep reading and writing
- [ ] **T-220** Convert reading and writing modules for `AUDIO` access (design in PRD-017)
- [ ] **T-230** Exclude skipped modules from lesson, unit and mastery totals so 100% is reachable
- [ ] **T-240** Do not require speaking content: a `LANGUAGE` course completes without any speaking module

## Tests

- [ ] **T-410** Unit tests for the schema checks, `native` selection, skill gating and progress totals
- [ ] **T-420** Unit tests for per-segment language tags and voice selection with a fake backend
- [ ] **T-430** Cypress e2e: a `LANGUAGE` journey in both instruction languages, with `VISUAL` access skipping listening, selectors kept in lockstep (ADR-022); other courses unchanged

## Course validation

- [x] **T-300** Add the rule to the PRD-022 validator (CTX-006) instead of writing a separate check: `skill` and `native`: every module of a `LANGUAGE` course has a known `skill`

## Docs

- [ ] **T-510** Add a `LANGUAGE` course example and the `native`, `skill` and language-tag rules to the template and the course-creator guide
- [ ] **T-520** Mark PRD-016 and this list Complete, update `REGISTRY.md`, append a `RUN.md` entry, and log decisions in `DEC-016.jsonl`

## Validation

- [ ] **T-900** `yarn type-check`, `yarn lint` and `yarn circular` clean
- [ ] **T-910** `make` passes with no stderr output
- [ ] **T-920** `make test` passes
- [ ] **T-930** Replay diff shows no deviations
- [ ] **T-940** Smoke test by hand on Web, Android and Linux Electron: both instruction languages, English and Spanish voices, `VISUAL` skipping
- [ ] **T-950** Confirm the session is on the host, run `make pipeline` from `/workspace`, resolve every SpoonFeeder issue in `audit.json`
- [ ] **T-960** Commit and push the branch
