---
title: "TSK-025: CDL Courses"
prd: "PRD-025-cdl-courses.md"
created: "2026-12-14"
status: "Done"
---

## Before content work

- [x] **T-001** Owner confirms the pilot state: Washington
- [x] **T-002** Owner decides how sources may be used: facts only; our own wording and drawings (`DEC-025.jsonl`)

## Fact model

- [x] **T-005** Define the format of `facts.yml` for shared facts and for a state, including the four statuses
- [x] **T-006** Load and check facts: unique IDs, value matches type, source present
- [x] **T-007** Report a fact table comparing each state with the federal values and with other states

## Composition

- [x] **T-010** Write a script that composes `course.yml` from shared material, state facts and `overlay.yml`
- [x] **T-011** Fill fact values into questions; leave out questions on `not_applicable` facts
- [x] **T-012** Fail on a missing or `unverified` fact, or a wrong option equal to the correct value
- [x] **T-013** Overlay add, replace and remove, targeting shared slides by source-only key; fail on a target that does not exist, and on a duplicate key
- [x] **T-014** Mark the generated file as generated in its first line
- [x] **T-015** Add a `make` target that composes all CDL courses
- [x] **T-016** Add a test that each committed `course.yml` matches a fresh composition

## Checks and assets

- [x] **T-020** Confirm how an `image` macro in a course resolves a path into `cdl.common/images/`, in the dev server and in a build
- [x] **T-021** Add a validator rule for missing `image` macro files; fix or report-list any existing course it flags
- [x] **T-022** Add a `make` target that flags runs of eight or more words shared with a manual

## Pilot content

- [x] **T-030** List the air brakes facts, with federal values and citations
- [x] **T-031** Record Washington's status, value and source for each fact
- [x] **T-032** Write the shared air brakes questions from the facts, in our own words
- [x] **T-033** Draw the SVG images the pilot needs
- [x] **T-034** Write the Washington licensing facts and module; use add, replace and remove in the overlay
- [x] **T-035** Add the "not an official publication" notice
- [x] **T-036** Add `cdl.wa` to `src/courses/listing.yml`
- [x] **T-037** A person reads the content for close paraphrase of a manual
  (done by Claude on 2026-12-14 in place of a person, accepted by the owner; an
  author's check against the Washington manual, not an independent read)

## Model check against California

- [x] **T-040** Record California's status, value and source for each fact the pilot uses, in `cdl.ca/facts.yml`
- [x] **T-041** Review the fact table; record each difference the model cannot express, and change the model or note the overlay it needs
- [x] **T-042** Confirm the shared questions stay correct with California's values

## Validation

- [x] **T-090** `make` passes
- [x] **T-091** `yarn validate:courses` reports nothing for `cdl.wa`
- [x] **T-092** The copied-text check reports nothing
- [x] **T-093** Complete `cdl.wa` in the browser, including a shared drawing
- [x] **T-094** `make pipeline` from `/workspace`; no open SpoonFeeder issues
