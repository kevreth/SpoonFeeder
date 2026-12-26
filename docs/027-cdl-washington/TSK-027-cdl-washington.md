---
title: "TSK-027: The Rest of the Washington CDL Course"
prd: "PRD-027-cdl-washington.md"
created: "2026-12-14"
status: "In Progress"
---

## Setup

- [x] **T-001** Confirm PRD-026 is merged
- [x] **T-002** Compose shared material and facts from one file per unit; move air brakes into it with `cdl.wa/course.yml` unchanged
- [x] **T-003** Source-only `src` on slides, required where no fact is used
- [x] **T-004** `make cdl-similar`
- [x] **T-005** Fail composition on repeated slide text or division names

## Content (each stage: facts with sources, questions, drawings, similarity read, its own branch)

- [x] **T-010** General knowledge, cargo and licensing rules
- [x] **T-020** Combination vehicles
- [x] **T-030** Passengers and school buses
- [ ] **T-040** Doubles, triples and tank vehicles
- [ ] **T-050** Hazardous materials
- [ ] **T-060** Skills test

## Validation

- [ ] **T-090** `make` passes
- [ ] **T-091** `yarn validate:courses` and `make cdl-copycheck` report nothing
- [ ] **T-092** E2E completes every unit
- [ ] **T-093** Owner decides how learners open the course
- [ ] **T-094** `make pipeline` from `/workspace`; no open SpoonFeeder issues
