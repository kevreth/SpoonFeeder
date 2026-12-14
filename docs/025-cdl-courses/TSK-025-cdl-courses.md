---
title: "TSK-025: CDL Courses"
prd: "PRD-025-cdl-courses.md"
created: "2026-12-14"
status: "TODO"
---

## Before content work

- [ ] **T-001** Owner confirms the pilot state (proposed: Washington)
- [ ] **T-002** Owner confirms whether manual images and wording may be reused; record the answer in `DEC-025.jsonl`

## Composition

- [ ] **T-010** Write a script that composes `course.yml` from `cdl.common/common.yml` and a state's `overlay.yml`, with add, replace and remove
- [ ] **T-011** Fail composition on an overlay target that does not exist or is ambiguous
- [ ] **T-012** Mark the generated file as generated in its first line
- [ ] **T-013** Add a `make` target that composes all CDL courses
- [ ] **T-014** Add a test that each committed `course.yml` matches a fresh composition

## Assets

- [ ] **T-020** Confirm how an `image` macro in a course resolves a path into `cdl.common/images/`, in the dev server and in a build
- [ ] **T-021** Add a validator rule for missing `image` macro files; fix or report-list any existing course it flags
- [ ] **T-022** Copy only the images the pilot uses (depends on T-002)

## Pilot content

- [ ] **T-030** Write the shared air brakes material in `common.yml`
- [ ] **T-031** Write the Washington licensing module in `cdl.wa/overlay.yml`
- [ ] **T-032** Check the air brakes material against the Washington manual, and use a replacement and a removal where it differs
- [ ] **T-033** Add `cdl.wa` to `src/courses/listing.yml`

## Validation

- [ ] **T-090** `make` passes
- [ ] **T-091** `yarn validate:courses` reports nothing for `cdl.wa`
- [ ] **T-092** Complete `cdl.wa` in the browser, including a shared image
- [ ] **T-093** `make pipeline` from `/workspace`; no open SpoonFeeder issues
