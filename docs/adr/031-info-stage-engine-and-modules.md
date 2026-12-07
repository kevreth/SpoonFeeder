---
title: "ADR-031: info stage — one engine in the app, one stage module per course"
status: "Accepted"
date: "2026-12-07"
relates_to: "PRD-013-info-stage.md"
---

## Confirmation

Confirmed by the owner on 2026-12-07. Since it was written, the PRD adds TypeScript stage modules, the code-only rule and a responsive contract (the module receives the real canvas size instead of a fixed frame); the decision here stands unchanged.

## Context

PRD-013 adds an animated scene that persists behind consecutive info slides. Prototypes for the `history`, `docker`, `bash` and `javascript` courses showed that the engine (eased scalars, timers, reduced motion, idle detection, drawing helpers) is identical across subjects, while the scene (what is drawn and which states exist) is entirely subject-specific. Three questions had real alternatives: where the code lives, how a slide refers to it, and how it is drawn.

Constraints: info slides must not auto-advance and must stay one learner action each; `txt` is the save key and cannot change; the existing `html=` embed mechanism recreates its content on every slide; course folders are bundled by a build-time plugin keyed on `COURSE` and must work offline and in the Capacitor and Electron builds.

## Alternatives Considered

**A. One self-contained script per slide, through the existing `html=` embed.**
- Pros: no new schema, no new component; works today.
- Cons: the embed is destroyed and recreated with each slide, so there is no continuity, which is the point of the feature; every slide would carry a copy of the engine; nothing is shared or testable.

**B. All animation code in one app-wide module.**
- Pros: one place to maintain.
- Cons: it would have to know every course's subject matter; each new course edits application code; courses cannot be authored independently, which breaks the model that a course is a folder of content.

**C. An engine in the app and one stage module per course (chosen).**
- Pros: the engine is written, typed and tested once; a course supplies only its scene; the contract (`draw` is a pure function of scalars) makes every state testable with a fake context; courses without a stage are untouched.
- Cons: a new content file type with a trusted-code contract; the loader and schema grow; authors write TypeScript or JavaScript.

**Rendering: canvas 2D versus DOM/SVG with CSS transitions.**
- Canvas: continuous camera zooms across orders of magnitude, many small shapes and per-frame crossfades are direct to express, and a pure draw function is trivial to smoke-test. Text is not selectable or translatable by the browser.
- DOM/SVG: native accessibility and styling, but camera zooms and label crossfades become fights with layout and transitions, and testing needs a browser.
- Accessibility cost of canvas is covered by the content rule: the stage is `aria-hidden` and the text card remains the complete statement.

## Decision

Implement the stage as an engine in `src/ts/main/stage/` and a `StagePlayer.vue` in the Vue layer, rendered outside the keyed exercise component so it persists across consecutive slides that name the same stage. Each course supplies stage modules in its own folder, declared in a `stages` map in `course.yml` and referenced from info slides by a `stage` field naming a stage and a state. Draw with canvas 2D. Every animated quantity is a scalar stepped by the engine; `draw` reads scalars and nothing else.

## Rationale

Option C is the only one that gives continuity (A cannot) while keeping subject matter in course folders (B cannot). The cost of a new trusted-code file type is the same trust the repository already extends to `html=` embeds with scripts. Making animation a function of scalars is what lets reduced motion, restore-on-reload, cancellation and the smoke test all be implemented once in the engine rather than in each scene.

## Consequences

- Easier: adding a stage to another course is one module and some `stage:` fields; the engine, accessibility behaviour and tests are inherited. Every state of every stage is checked by the unit suite.
- Easier: slides without `stage` are byte-for-byte unchanged, so the feature can be adopted course by course.
- Harder: the loader, schema and course template carry a new concept, and authors need a guide (CTX-003).
- Harder: the canvas is invisible to assistive technology, so authors must keep the text card complete; this is a review rule, not an enforced one.
- Harder: stage modules are trusted code, so third-party course content cannot supply one without review.
- Open for later: using the stage as an answer surface for exercises, and backward navigation, which the absolute per-slide targets are designed to allow but this epic does not build.
