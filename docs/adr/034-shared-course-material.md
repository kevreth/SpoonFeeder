---
title: "ADR-034: shared course material is composed ahead of time, not by the app"
status: "Accepted"
date: "2026-12-14"
relates_to: "PRD-025-cdl-courses.md"
---

## Context

Up to 52 CDL courses share most of their content. A course is one `course.yml`, loaded whole by the app and validated whole by the tests. Slides are identified by their `txt`.

## Alternatives Considered

**Compose with a script; commit the result.** The app, validator and saved data are unchanged, and a diff shows exactly what a shared edit does to each state. The repository holds repeated text, and someone can edit a generated file by mistake.

**Compose at build time; do not commit the result.** No repeated text in the repository. The dev server, tests and build all have to compose first, and the effect of an edit is not visible in review.

**Compose in the app: the loader reads includes.** No generated files. It changes the loader, the validator and the build, and each learner's device does work that could be done once.

**Fifty-two independent courses.** Nothing to build. Every correction is made up to 52 times.

## Decision

A script composes each state's `course.yml` from shared material and a per-state overlay. The result is committed, and a test fails when it is stale or hand-edited.

## Rationale

It adds sharing without touching the running app, and the committed output keeps review and the existing validation as they are.

## Consequences

- Editing shared material requires recomposing, and produces a diff in every state course.
- At 52 courses the repeated text and diff size may become a burden; revisit build-time composition then.
- The build copies all of `src/courses` into the app, so shared images and 52 courses would enlarge every build, including builds that need none of them. This is not solved here and should be before the full rollout.
- [ADR-035](035-course-fact-model.md) adds a fact model: differences in value come from each state's facts, leaving overlays for differences in substance.
