---
title: "TSK-013: Info Stage — A Persistent Animated Scene Behind Consecutive Info Slides"
prd: "PRD-013-info-stage.md"
created: "2026-12-07"
status: "In Progress"
---

## Setup

- [x] **T-001** Resolve the PRD's open questions with the owner: TypeScript, a `<stage>/<state>` string, resume across non-stage slides, animate in on first view and draw complete on reload (recorded in `DEC-013.jsonl` and the PRD's Resolved questions)
- [x] **T-002** Pull the latest `main` and create branch `feat/013-info-stage`
- [x] **T-003** Re-read ADR-019 (Pinia slide-store bridge), ADR-022 (e2e selector lockstep), ADR-015 (differential replay), PRD-012 (the display-only `SlideInterface` field precedent) and `InfoExercise.vue` (script re-creation, `postRender`, the `answer` emit on mount)
- [ ] **T-004** Record a baseline snapshot with `yarn test:e2e:snapshot` and confirm `yarn test:diff` shows no deviations before any code changes
- [ ] **T-005** (dev server and web build confirmed; Capacitor and Electron builds not run) Confirm how the `quasar.config.cjs` course plugin bundles a course folder and how a per-course module can be imported by `COURSE`, including the Capacitor and Electron builds and offline use; record the finding in `DEC-013.jsonl`
- [x] **T-006** Copy the prototype source (the engine, the shared helpers and the two Big History stage modules) from the pages listed in the PRD's References into the working tree as a reference; the scratch copies may be cleared
- [x] **T-008** WebGL investigation: findings and recommendation written into the PRD (stay on canvas 2D; revisit only when a stage needs lighting or very large point counts)
- [x] **T-007** Confirm ADR-031's decision with the owner (confirmed 2026-12-07; recorded in `DEC-013.jsonl`)

## Model and schema

- [x] **T-010** Add the optional `stages` map to the course schema (`src/courses/template/schema.yml` and the validation in `src/ts/main/course/`) and document it in the template
- [x] **T-020** Add `stage` to `SlideInterface` and to `Info.setProperties` in `slideTypeInfo.ts`; carry it through `jsonProcessor.ts`; `txt` stays the save key and is untouched
- [ ] **T-030** (missing file, bad reference, unknown id and non-info slides are validator findings; unknown state names are caught by the stage smoke test, not at load time) Validate at load time: an unknown stage id, an unknown state name, a missing stage file, or `stage` on a non-info slide fails with an error naming the course, module and slide
- [x] **T-040** Slides without `stage` produce the same slide objects as before (checked against the T-004 baseline)

## Engine

- [x] **T-110** Define the `StageModule`, `StageState` and `StageView` types in `src/ts/main/stage/`, exported through the barrel; the module declares `aspect`, `draw` receives `view`, and there is no fixed virtual size
- [x] **T-120** Implement scalar stepping: exponential per-scalar rate, linear per-scalar speed, convergence, and exact snap within a small epsilon
- [x] **T-130** Implement enter choreography: `later(ms, fn)` timers that are all cancelled when the slide changes or the stage unmounts
- [x] **T-140** Implement idle detection: run only while a scalar is moving or a timer is pending, stop with a final draw, and restart on any change
- [x] **T-150** Implement reduced motion: scalars snap to targets and `later` callbacks run immediately
- [x] **T-160** Implement the drawing helpers (text, rounded rectangle with a path fallback where `roundRect` is missing, line, arrow, dot) as pure functions of a context; the text helper clamps to `view.minText`
- [x] **T-180** Implement the view: real canvas size in CSS pixels, orientation, minimum text size; re-layout on resize and rotation without touching scalars, timers or the current state
- [ ] **T-165** (optional, only when a stage first needs it) Add a 3D projection helper to the drawing helpers: perspective and rotation as a pure function, with yaw, pitch and distance as ordinary scalars
- [x] **T-170** Keep the engine free of Vue and global state so it can run under Vitest and jsdom with a fake context

## Presentation

- [x] **T-210** Write `StagePlayer.vue`: the canvas, device-pixel-ratio sizing, passing the real view to the module, redraw on resize and rotation, `aria-hidden`, and a `data-cy="stage"` selector
- [x] **T-215** Do not mount the stage when the container's aspect is outside the module's `aspect` range; the slide then shows only its text card
- [x] **T-220** Render `StagePlayer` in `IndexPage.vue` above the exercise component and outside its `:key`, keeping it mounted across consecutive slides with the same stage id and unmounting it otherwise
- [x] **T-230** Keep scalar values across same-stage slides so the next state is reached by animation; after a non-stage slide the stage resumes from its kept scalar values for the rest of the lesson
- [x] **T-240** Animate the opening state in on first view, and draw the target state immediately on the `restored` path, with no tween and no enter choreography
- [ ] **T-250** Confirm the Continue button is never disabled, delayed or moved by the stage, and that `handleAnswer` and `handleContinue` are untouched
- [ ] **T-260** Confirm `ReviewSession.vue` and review prompts never render a stage
- [ ] **T-270** (portrait stacks the stage above the card; short landscape hides the stage instead of side by side) Layout: portrait puts the stage above the info card with a height cap that keeps Continue on screen without scrolling; short landscape screens put the stage and card side by side; no layout shift on mount
- [ ] **T-275** Start from 12 px minimum text, a portrait height cap near 40% of the viewport height and side-by-side below about 500 px tall in landscape; tune them on real devices or the emulator and record the final values in `DEC-013.jsonl`

## Course delivery

- [x] **T-310** Import stage modules by `COURSE` through the course-content plugin, so a build bundles only the selected course's stages
- [x] **T-320** Port the Big History timeline prototype to `src/courses/history/stage.timeline.ts` (states for the opening lesson's info slides: the eras and the units of time), with a landscape layout and a portrait layout (a vertical time axis), or declare an `aspect` range that excludes portrait until one exists
- [x] **T-330** Port the cosmological-era prototype to `src/courses/history/stage.cosmological.ts` (states for the cosmological lesson's info slides, including the reversal of counting direction), with the same portrait handling as T-320
- [x] **T-340** Declare `stages` in `src/courses/history/course.yml` and add `stage:` to the info slides that use them; leave every other slide and every existing `html=` embed unchanged
- [x] **T-350** Check that every fact the stages show also appears in the slide text (the content rule); fix any stage label that carries information the text does not
- [ ] **T-360** Add the `stages` example to the course template with a minimal stage module

## Tests

- [x] **T-410** Engine unit tests: exponential and linear stepping, convergence and snapping, idle stop and restart, timer cancellation, reduced motion, and behaviour after unmount
- [ ] **T-420** Schema and loading unit tests: valid `stages` and `stage`, unknown id, unknown state, missing file, `stage` on a non-info slide, and slides without `stage` unchanged
- [x] **T-430** Stage-module smoke test: load every stage module in every course and draw every state against a fake context at its target values and at intermediate values, across the viewport matrix 360×640, 640×360, 768×1024 and 1280×800 (those within the module's `aspect` range), failing on text below `minText` or overlapping labels measured with `measureText`; wire it into `yarn test:unit`
- [x] **T-435** Code-only guard: a unit test that scans the engine and every stage module for imports of non-code files (images, media, fonts, `.wasm`) and fails on any, wired into `yarn test:unit`
- [x] **T-440** `StagePlayer` component tests: mount and unmount, persistence across same-stage slides, unmount on a slide without a stage, the restored path, resize and rotation keeping scalars and state, not mounting outside the `aspect` range, and `aria-hidden`
- [ ] **T-450** (`cypress/e2e/stage.cy.ts` covers the first two stage slides and phone portrait, not the whole history journey) Cypress e2e: the `history` journey completes with stages present, Continue is one click per slide, and selectors are kept in lockstep (ADR-022); the `test` course journey is unchanged
- [ ] **T-455** (phone portrait and desktop covered; phone landscape not) Cypress responsive checks at phone portrait, phone landscape and desktop viewports: stage hidden outside the `aspect` range, Continue visible without scrolling in portrait, and screenshots kept for review

## Course validation

- [x] **T-300** Add the rule to the PRD-022 validator (CTX-006) instead of writing a separate check: `stage`: unknown stage id or state, missing stage file, or `stage` on a non-info slide

## Docs

- [ ] **T-510** Write `docs/ctx/CTX-003-stage-authoring.md`: the module contract, the content rule, state and scalar design, and a worked example; link to the Animation section of CTX-002 for the why and its four review tests
- [ ] **T-520** Update the course-creator guide and template documentation that describe slide types and course schema
- [ ] **T-530** Mark PRD-013 and this task list Complete, update `REGISTRY.md`, append a `RUN.md` entry, and log decisions in `DEC-013.jsonl`

## Validation

- [x] **T-900** `yarn type-check`, `yarn lint` and `yarn circular` clean
- [x] **T-910** `make` passes (lint, type-check, unit tests, coverage), with no stderr output
- [ ] **T-920** `make test` passes (full suite including Cypress e2e)
- [ ] **T-930** Replay diff shows no deviations: `npx start-server-and-test 'quasar dev --port 9000' http://127.0.0.1:9000 'yarn test:diff'`
- [x] **T-934** First-pass stage suitability review of every course, in `docs/ctx/CTX-005-stage-suitability.md`
- [ ] **T-935** The owner reviews the Docker, Bash and JavaScript prototypes and says which meet the bar before any stage beyond `history` is built
- [ ] **T-940** Smoke test by hand: `COURSE=history quasar dev`, step through both stage lessons on a laptop and on a real phone in portrait and landscape, rotating mid-slide, with and without reduced motion, and reload mid-run to confirm the restored path
- [ ] **T-945** Build the Android APK and confirm a stage renders, animates, and re-lays out on rotation in the emulator and, where available, on a phone
- [ ] **T-950** Confirm the session is on the host, then run `make pipeline` from `/workspace` and resolve every SpoonFeeder issue in `audit.json`
- [ ] **T-960** Commit and push the branch
