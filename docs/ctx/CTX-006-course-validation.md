---
title: "CTX-006: Course validation — rules, how to add one, and report versus fail"
updated: "2026-12-08"
relevant_to: "PRD-022, PRD-013, PRD-015, PRD-016, PRD-017, PRD-020"
---

The validator is in `src/ts/main/course/validate/`. It is a pure function of a parsed course: `validateCourse({ course, data, processed, fileExists })` returns findings. `yarn validate:courses` prints the report for every course, and `src/ts/test/course/allCourses.test.ts` runs it as part of `make`.

## Rule contract

A rule is `{ id, severity, check(data, context, report) }`. `data` is the parsed `course.yml` before processing. `context` gives the course folder name, every authored slide with its unit, lesson and module indexes (cluster children expanded), the processed slide texts, and `fileExists`. A rule calls `report(message, { path, slide })` for each problem and never reads the disk itself.

## Adding a rule

1. Write the rule object in `rules.ts` and list it in `RULES`.
2. Add one passing and one failing case to `src/ts/test/course/validate.test.ts`.
3. Run `yarn validate:courses`. List each course that still has findings under the rule id in `reportOnly.ts`.

A rule fails the build for every course not listed. When a course is fixed, remove it from the list; the all-courses test fails if a listed course no longer has the finding, so lists cannot go stale.

## What the loader does that the rules rely on

- `mc` takes its answer from the **first option**; an authored `ans` is ignored. `ma` and `ema` take the first `numans` options.
- An unknown slide `type` loads silently as `info`.
- `svg=name` and `html=name` in text resolve to `src/courses/<course>/name.svg` and `.html`.
- `txt` is the save key, so two processed slides with the same text share progress.
