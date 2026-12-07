---
title: "TSK-022: Course File Validation"
prd: "PRD-022-course-validation.md"
created: "2026-12-07"
status: "In Progress"
---

## Setup

- [x] **T-001** Resolve the PRD's open questions with the owner (recorded in `DEC-022.jsonl` and the PRD's Resolved questions)
- [x] **T-002** Pull the latest `main` and create branch `feat/022-course-validation`
- [x] **T-003** Re-read `allCourses.test.ts`, `processJson.ts`, `jsonProcessor.ts`, the slide factory and the template schema
- [ ] **T-004** Record a baseline snapshot with `yarn test:e2e:snapshot` and confirm `yarn test:diff` shows no deviations

## Validator

- [x] **T-010** Define the `Rule`, `Finding` and `Context` types in `src/ts/main/course/validate/`
- [x] **T-020** Implement the runner: run every rule, collect findings, apply each rule's `fail` or `report` mode per course, and return an exit status
- [x] **T-030** Implement the rule registry so a rule is added with one function and one test
- [x] **T-040** Implement the starting rules: `parse`, `structure`, `slide-type`, `required-fields`, `duplicate-txt`, `answer-in-options`, `assets-exist`, `course-type`
- [x] **T-050** Use the summary path convention for finding locations
- [ ] **T-060** (text report done; JSON output not written, since nothing consumes it yet) Implement the text and JSON reports

## Command line and build

- [x] **T-110** Add `yarn validate:courses` running the validator over every course in `src/courses`
- [x] **T-120** Run it from `make` and fail on `error` findings in `fail`-mode rules
- [x] **T-125** Add a test that the template's `schema.yml` slide types and fields agree with the validator's, so the two cannot drift
- [x] **T-130** Replace the parse-only `allCourses.test.ts` with a run of the validator

## Course results

- [x] **T-210** Run the starting rules over every course in report mode and record the findings in a report
- [ ] **T-220** (history missing file fixed; the rest are in stub courses or need content decisions) Fix each finding in its course, tracked per course
- [ ] **T-230** Move each rule to `fail` mode once no course reports it

## Tests

- [x] **T-410** Unit tests for each rule against a passing and a failing course
- [x] **T-420** Unit tests for the runner: severity, mode, ordering, JSON output, exit status
- [x] **T-430** End-to-end run over every shipped course

## Docs

- [x] **T-510** Write `docs/ctx/CTX-006-course-validation.md`: the rule contract, how another epic adds a rule, and how a rule moves from report to fail
- [x] **T-520** Update PRD-013, 014, 015, 016, 017 and 020 task lists to add their rules here instead of writing separate checks
- [ ] **T-530** Mark PRD-022 and this list Complete, update `REGISTRY.md`, append a `RUN.md` entry, and log decisions in `DEC-022.jsonl`

## Validation

- [x] **T-900** `yarn type-check`, `yarn lint` and `yarn circular` clean
- [x] **T-910** `make` passes with no stderr output
- [ ] **T-920** `make test` passes
- [ ] **T-930** Replay diff shows no deviations
- [ ] **T-950** Confirm the session is on the host, run `make pipeline` from `/workspace`, resolve every SpoonFeeder issue in `audit.json`
- [ ] **T-960** Commit and push the branch
