---
title: "PRD-022: Course File Validation — One Check That Every Course Must Pass"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-07"
status: "Active"
priority: "Medium (the narration and access epics add rules that need a home)"
---

## Problem

Course files are checked in pieces, and several rules are not checked at all.

- `src/ts/test/course/allCourses.test.ts` proves only that every `course.yml` parses and processes into slides. It was added after eight courses were found broken on `main` unnoticed.
- `src/courses/template/schema.yml` is a Yamale schema run by hand with the template's `makefile`. Nothing runs it on the shipped courses, and it only describes the template's slide types.
- Rules live in loaders and components instead: the duplicate-text warning in `processJson.ts` is only a `console.warn`, although `txt` is the save key and a duplicate corrupts progress.
- The narration, access and stage epics each add load-time rules (PRD-013 `stage`, PRD-014 `course_type`, PRD-015 allowed slide types, PRD-016 `skill` and `native`, PRD-017 spoken forms and region descriptions). Without one home for them, each epic would add its own ad-hoc check and its own error format.

## Scope

In scope:
- One validator in `src/ts/main/course/` (framework-agnostic) that takes a parsed course and returns a list of findings, each with a severity, a rule id, and the course, unit, lesson, module and slide it concerns.
- A command-line entry and a unit test that run it over every shipped course.
- A rule registry that other epics add rules to, so a rule is one function and one test.
- Report mode and fail mode, per rule, so a new rule can be introduced without breaking every build (the PRD-017 sequencing).
- Moving the existing checks into rules: course parses, structure (units, lessons, modules), duplicate `txt`, slide type known, per-type required fields.

Out of scope:
- Checking that course content is correct or well written.
- Replacing the Yamale template schema for authors who use it; it stays, and is generated or checked against the same rules where practical (resolved question 2).
- The rules themselves that other epics define; they are added by those epics.

## Rules to start with

| Rule id | Checks | Severity |
|---|---|---|
| `parse` | The YAML parses and has a name and units | error |
| `structure` | Units contain lessons, lessons contain modules, modules contain `inst` or `exercises` (empty divisions are allowed, as the loader allows them) | error |
| `slide-type` | Every `type` is known to the slide factory | error |
| `required-fields` | Each type has the fields it needs (`o` for `mc`, `o` and `numans` for `ma`, `ans` for `bool`, and so on), taken from the slide type's own definition | error |
| `duplicate-txt` | No two slides share `txt` after processing, since `txt` is the save key | error |
| `answer-in-options` | An authored `mc` `ans` equals the first option (the loader takes the first option and ignores `ans`), and `numans` for `ma` and `ema` is within the option count | error |
| `assets-exist` | Every `img`, `map` file and `html=` embed resolves to a file in the course folder | error |
| `course-type` | `course_type` is a known value (PRD-014) | error |

Rules from other epics are added later: `stage` (PRD-013), `child-types` (PRD-015), `skill` and `native` (PRD-016), `spoken-forms` and `region-descriptions` (PRD-017), `reading-types` (PRD-020).

## Design

- A rule is `{ id, severity, check(course, context) => Finding[] }`. The context carries the course name, the processed slide list and a file-existence function, so rules never touch the disk directly and run under Vitest with plain objects.
- A finding is `{ rule, severity, course, path, slide?, message }`. `path` uses the same unit, lesson and module indexes as the summary (`SummaryLine.path`) so a finding can point at a place.
- Each rule has a mode per course: `fail` or `report`. The default for a new rule is `report`. A rule moves to `fail` in the release where no course reports it. This is the same plan as the PRD-017 check, and PRD-017's check is one rule here.
- Output: a text report for people and JSON for tools. `make` fails on any `error` finding in a rule whose mode is `fail`.
- The validator is a pure function of its input. Running it at load time in the app is not done (resolved question 3); the command-line run is the only one.

## Success Criteria

- One command validates every shipped course and prints findings with the course, place and rule.
- `make` fails when a course breaks a `fail`-mode rule, and passes today's courses with the starting rules in `fail` mode or reported.
- A new epic adds a rule by adding one function and one test, with no change to the runner.
- The duplicate-`txt` check can no longer pass silently.
- Findings from the starting rules on the current courses are triaged and recorded, and every fix is a content change in that course.

## Testing

- Each rule against a passing course and a failing course built from plain objects.
- The runner: severity, mode, ordering, JSON output and exit status.
- The path in a finding matches the summary path convention.
- An end-to-end run over every shipped course, replacing the parse-only test in `allCourses.test.ts`.

## Resolved questions

1. Report-mode results go in the report only; there is no committed baseline file.
2. The template's Yamale schema is kept by hand, and a test checks that its slide types and fields agree with the validator's.
3. Validation runs from the command line and `make` only; the app does not run it at load time beyond the existing checks such as `course_type`.
4. `assets-exist` flags missing files only; unreferenced files are not reported.

## Open questions

None.

## References

- `src/ts/test/course/allCourses.test.ts`, `src/courses/template/schema.yml`, `src/ts/main/course/courseData/processJson.ts`
- PRD-013, PRD-014, PRD-015, PRD-016, PRD-017, PRD-020
