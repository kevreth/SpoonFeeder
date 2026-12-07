---
title: "TSK-013: Info Stage — A Persistent Animated Scene Behind Consecutive Info Slides"
prd: "PRD-013-info-stage.md"
created: "2026-12-07"
status: "TODO"
---

## Setup

- [ ] **T-001** Resolve the PRD's remaining open questions with the owner (YAML shape, behaviour across a non-stage slide, first-view animation); module language is resolved as TypeScript and update the PRD; record each answer in `DEC-013.jsonl`
- [ ] **T-002** Pull the latest `main` and create branch `feat/013-info-stage`
- [ ] **T-003** Re-read ADR-019 (Pinia slide-store bridge), ADR-022 (e2e selector lockstep), ADR-015 (differential replay), PRD-012 (the display-only `SlideInterface` field precedent) and `InfoExercise.vue` (script re-creation, `postRender`, the `answer` emit on mount)
- [ ] **T-004** Record a baseline snapshot with `yarn test:e2e:snapshot` and confirm `yarn test:diff` shows no deviations before any code changes
- [ ] **T-005** Confirm how the `quasar.config.cjs` course plugin bundles a course folder and how a per-course module can be imported by `COURSE`, including the Capacitor and Electron builds and offline use; record the finding in `DEC-013.jsonl`
- [ ] **T-006** Copy the prototype source (the engine, the shared helpers and the two Big History stage modules) from the pages listed in the PRD's References into the working tree as a reference; the scratch copies may be cleared
- [ ] **T-008** WebGL investigation (PRD open question 5): raw WebGL without a library, unit-testing approach, Capacitor and Electron performance, context loss, and a concrete subject that needs it; write the findings as an ADR or CTX document and a recommendation
- [ ] **T-007** Confirm ADR-031's decision with the owner, then mark it Accepted

## Model and schema

- [ ] **T-010** Add the optional `stages` map to the course schema (`src/courses/template/schema.yml` and the validation in `src/ts/main/course/`) and document it in the template
- [ ] **T-020** Add `stage` to `SlideInterface` and to `Info.setProperties` in `slideTypeInfo.ts`; carry it through `jsonProcessor.ts`; `txt` stays the save key and is untouched
- [ ] **T-030** Validate at load time: an unknown stage id, an unknown state name, a missing stage file, or `stage` on a non-info slide fails with an error naming the course, module and slide
- [ ] **T-040** Slides without `stage` produce the same slide objects as before (checked against the T-004 baseline)

## Engine

- [ ] **T-110** Define the `StageModule` and `StageState` types in `src/ts/main/stage/`, exported through the barrel
- [ ] **T-120** Implement scalar stepping: exponential per-scalar rate, linear per-scalar speed, convergence, and exact snap within a small epsilon
- [ ] **T-130** Implement enter choreography: `later(ms, fn)` timers that are all cancelled when the slide changes or the stage unmounts
- [ ] **T-140** Implement idle detection: run only while a scalar is moving or a timer is pending, stop with a final draw, and restart on any change
- [ ] **T-150** Implement reduced motion: scalars snap to targets and `later` callbacks run immediately
- [ ] **T-160** Implement the drawing helpers (text, rounded rectangle with a path fallback where `roundRect` is missing, line, arrow, dot) as pure functions of a context
- [ ] **T-165** (optional, only when a stage first needs it) Add a 3D projection helper to the drawing helpers: perspective and rotation as a pure function, with yaw, pitch and distance as ordinary scalars
- [ ] **T-170** Keep the engine free of Vue and global state so it can run under Vitest and jsdom with a fake context

## Presentation

- [ ] **T-210** Write `StagePlayer.vue`: the canvas, device-pixel-ratio sizing, scaling the module's `vw` by `vh` to the container, redraw on resize, `aria-hidden`, and a `data-cy="stage"` selector
- [ ] **T-220** Render `StagePlayer` in `IndexPage.vue` above the exercise component and outside its `:key`, keeping it mounted across consecutive slides with the same stage id and unmounting it otherwise
- [ ] **T-230** Keep scalar values across same-stage slides so the next state is reached by animation; apply the resolution of open question 3 (resume or restart after a non-stage slide)
- [ ] **T-240** Apply the resolution of open question 4 (first-view intro) and draw the target state immediately on the `restored` path, with no tween and no enter choreography
- [ ] **T-250** Confirm the Continue button is never disabled, delayed or moved by the stage, and that `handleAnswer` and `handleContinue` are untouched
- [ ] **T-260** Confirm `ReviewSession.vue` and review prompts never render a stage
- [ ] **T-270** Layout: the stage above the info card at every width, with no layout shift on mount

## Course delivery

- [ ] **T-310** Import stage modules by `COURSE` through the course-content plugin, so a build bundles only the selected course's stages
- [ ] **T-320** Port the Big History timeline prototype to `src/courses/history/stage.timeline.ts` (states for the opening lesson's info slides: the eras and the units of time)
- [ ] **T-330** Port the cosmological-era prototype to `src/courses/history/stage.cosmological.ts` (states for the cosmological lesson's info slides, including the reversal of counting direction)
- [ ] **T-340** Declare `stages` in `src/courses/history/course.yml` and add `stage:` to the info slides that use them; leave every other slide and every existing `html=` embed unchanged
- [ ] **T-350** Check that every fact the stages show also appears in the slide text (the content rule); fix any stage label that carries information the text does not
- [ ] **T-360** Add the `stages` example to the course template with a minimal stage module

## Tests

- [ ] **T-410** Engine unit tests: exponential and linear stepping, convergence and snapping, idle stop and restart, timer cancellation, reduced motion, and behaviour after unmount
- [ ] **T-420** Schema and loading unit tests: valid `stages` and `stage`, unknown id, unknown state, missing file, `stage` on a non-info slide, and slides without `stage` unchanged
- [ ] **T-430** Stage-module smoke test: load every stage module in every course and draw every state against a fake context at its target values and at intermediate values; wire it into `yarn test:unit`
- [ ] **T-435** Code-only guard: a unit test that scans the engine and every stage module for imports of non-code files (images, media, fonts, `.wasm`) and fails on any, wired into `yarn test:unit`
- [ ] **T-440** `StagePlayer` component tests: mount and unmount, persistence across same-stage slides, unmount on a slide without a stage, the restored path, resize, and `aria-hidden`
- [ ] **T-450** Cypress e2e: the `history` journey completes with stages present, Continue is one click per slide, and selectors are kept in lockstep (ADR-022); the `test` course journey is unchanged

## Docs

- [ ] **T-510** Write `docs/ctx/CTX-003-stage-authoring.md`: the module contract, the content rule, state and scalar design, and a worked example
- [ ] **T-520** Update the course-creator guide and template documentation that describe slide types and course schema
- [ ] **T-530** Mark PRD-013 and this task list Complete, update `REGISTRY.md`, append a `RUN.md` entry, and log decisions in `DEC-013.jsonl`

## Validation

- [ ] **T-900** `yarn type-check`, `yarn lint` and `yarn circular` clean
- [ ] **T-910** `make` passes (lint, type-check, unit tests, coverage), with no stderr output
- [ ] **T-920** `make test` passes (full suite including Cypress e2e)
- [ ] **T-930** Replay diff shows no deviations: `npx start-server-and-test 'quasar dev --port 9000' http://127.0.0.1:9000 'yarn test:diff'`
- [ ] **T-940** Smoke test by hand: `COURSE=history quasar dev`, step through both stage lessons at desktop width and at 360 px, with and without reduced motion, and reload mid-run to confirm the restored path
- [ ] **T-945** Build the Android APK and confirm a stage renders and animates in the emulator
- [ ] **T-950** Confirm the session is on the host, then run `make pipeline` from `/workspace` and resolve every SpoonFeeder issue in `audit.json`
- [ ] **T-960** Commit and push the branch
