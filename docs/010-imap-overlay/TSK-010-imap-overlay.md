---
title: "TSK-010: Image Map Overlay — Decouple `imap` From SVG Internals"
prd: "PRD-010-imap-overlay.md"
created: "2026-12-05"
status: "TODO"
---

## Setup

- [x] **T-001** Resolve the PRD's three open questions with the owner (overlay format, legacy support, keyboard access) and update the PRD; record each answer in `DEC-010.jsonl` (resolved 2026-12-05)
- [ ] **T-002** Pull the latest `main` and create branch `feat/010-imap-overlay`
- [ ] **T-003** Re-read ADR-022 (e2e selector lockstep), ADR-015 (differential replay), review PRD §10 (imap exclusion) and PRD-001 Phase 6 (the current `ImapExercise.vue` design)
- [ ] **T-004** Record a baseline snapshot with `yarn test:e2e:snapshot` and confirm `yarn test:diff` shows no deviations before any code changes
- [ ] **T-005** Confirm how course assets are bundled (the custom plugin in `quasar.config.cjs`) and how `img` paths resolve today, so `map` files can be served the same way, including offline; record the finding in `DEC-010.jsonl`
- [ ] **T-006** Write `docs/adr/028-imap-overlay-format.md` covering the decision to accept SVG overlays and `<area>`-style lists, and the removal of the id-in-image mechanism

## Model and parsing

- [ ] **T-010** Add the `map` field to `SlideInterface` and to `Imap.setProperties` in `slideTypeImap.ts`
- [ ] **T-020** Add a framework-agnostic overlay parser that turns inline markup or a loaded file into a list of regions (id and geometry), and rejects a missing `map`, duplicate region ids, and an `ans` that matches no region
- [ ] **T-030** Add a converter from `<area>`-style lists (`rect`, `circle` and `poly`) to the same region list, rejecting malformed input

## Presentation

- [ ] **T-110** Rewrite `ImapExercise.vue` to render the image as an ordinary `<img>` with the overlay layer directly on top at the same size, with no `SVGInjector` call
- [ ] **T-120** Make the overlay scale with the image at any container width (shared `viewBox` coordinate space)
- [ ] **T-130** Mark the chosen region correct or incorrect after an answer, and keep regions invisible beforehand
- [ ] **T-140** Preserve restore after reload through the existing `restored` prop, including a response saved before this change
- [ ] **T-150** Make regions keyboard-operable: focusable with Tab, activated with Enter or Space, with an accessible name from an optional name on each region
- [ ] **T-160** Keep `data-cy` selectors stable or update them in lockstep with the e2e specs (T-350)

## Migration

- [ ] **T-210** Convert the `src/courses/test/imap.svg` example to an image plus an overlay and update its `course.yml` entry
- [ ] **T-220** Convert the `imap` exercise in each of the eleven courses (`express`, `spring`, `node`, `react`, `typescript`, `quasar`, `kafka`, `kotlin`, `kubernetes`, `template`, `test`) to the new format
- [ ] **T-230** Update the course template and the `imap` documentation in `src/courses/template/schema.yml`, `src/courses/docker/schema.yml` and `src/courses/bash/schema.yml`
- [ ] **T-240** Remove the legacy id-in-image path and, if nothing else imports it, `@tanem/svg-injector` from `package.json`; refresh `yarn.lock`

## Tests

- [ ] **T-310** Update `src/ts/test/quiz/slide/slideType/imap.test.ts` for the new model and check `src/ts/test/globals.test.ts` for `imap` references
- [ ] **T-320** Unit tests for the overlay parser: inline versus file, missing `map`, duplicate ids, unknown `ans`, and the area-list converter
- [ ] **T-330** Component tests for `ImapExercise`: SVG and raster images, selection, correct and incorrect marking, restore, alignment under resizing, and keyboard operation
- [ ] **T-340** A course-content test that every shipped course's `imap` exercise loads with the new format
- [ ] **T-350** Update `cypress/e2e/functions.ts`, `review.cy.ts` and `spacedreview.cy.ts`, which currently depend on the shape ids coming from `imap.svg` (ADR-022)

## Docs

- [ ] **T-410** Note in `docs/review.prd.md` §10 that `imap` is still excluded and why, if the reason has changed
- [ ] **T-420** Mark PRD-010 and this task list Complete, update `REGISTRY.md` (and unblock PRD-011), append a `RUN.md` entry, and log decisions in `DEC-010.jsonl`

## Validation

- [ ] **T-900** `yarn type-check`, `yarn lint` and `yarn circular` clean
- [ ] **T-910** `make` passes (lint, type-check, unit tests, coverage), with no stderr output
- [ ] **T-920** `make test` passes (full suite including Cypress e2e)
- [ ] **T-930** Replay diff shows no deviations: `npx start-server-and-test 'quasar dev --port 9000' http://127.0.0.1:9000 'yarn test:diff'`
- [ ] **T-940** Smoke test: answer the `imap` exercise in the `test` course correctly and incorrectly, reload, and confirm the response restores
- [ ] **T-950** Confirm the session is on the host, then run `make pipeline` from `/workspace` and resolve every SpoonFeeder issue in `audit.json`
- [ ] **T-960** Commit and push the branch
