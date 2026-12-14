---
title: "PRD-024: Test Coverage — Honest Measurement, Exercise Components and Course Resume"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-14"
status: "Complete"
priority: "2 (quality debt)"
---

## Problem

The recorded line coverage is 86%, but it counts only files that a test loads. `vitest.config.ts` has no `coverage.include`, so a file no test imports is left out instead of counting as 0%.

Measured over all source files under `src/`, excluding tests and courses (2026-12-14, 867 tests passing):

| Area | Lines |
|---|---|
| All source | 66% (branches 57%) |
| Slide types, course loading, review, narration, stage | 94–98% |
| `src/vue/components` | 32% |
| `src/vue/pages/IndexPage.vue` | 0% |
| `quiz/slideDispatcher.ts` | 10% |

Ten exercise components have no unit coverage: `GapExercise`, `BinsExercise`, `BowtieLayout`, `ChoiceExercise`, `MatrixMultiExercise`, `ClozeTextExercise`, `ClozeTableExercise`, `MatrixSingleExercise`, `SelectExercise` and `SortExercise`.

The e2e course journey clicks through them, but plain `make` does not run e2e, the NGN formats are only answered correctly there, and no e2e test reloads in the middle of a course. Restoring an answered slide, and resuming the course, can break without any check noticing.

## Scope

**In:**

- Coverage measured over all source files.
- Component tests for the ten exercise components.
- Unit tests for `slideDispatcher.ts`.
- One e2e test that reloads mid-course.
- Coverage floors raised to match, and enforced by `make`.

**Out:**

- Tests for `IndexPage.vue`, `SpoonyChat.vue`, the course selector, settings, language switching and the progress table.
- `storageChecks.ts` (17%) and widening mutation testing beyond `saveData`.
- Instrumenting e2e runs for coverage.
- Running e2e from plain `make`.
- Refactoring the exercise components, including sharing their repeated answer and restore logic.

## Coverage measurement

In `vitest.config.ts`:

- `coverage.include`: `src/**/*.{ts,vue,js}`
- `coverage.exclude`: `src/ts/test/**`, `src/courses/**`, `src/**/*.d.ts`
- An alias for `#q-app`, without which the files that import it fail to parse and drop out of the report.

Do this first, so every later task is measured against the true number.

## Exercise component tests

Files go in `src/ts/test/vue/`, following `labelExercise.test.ts`: build the slide with its factory, mount with `@vue/test-utils`, and drive it through `data-cy` hooks. `ChoiceExercise` answers through `q-btn`, so its tests need a `q-btn` that emits clicks, not the `'q-btn': true` stub.

Each component is tested for:

1. **Correct answer:** the `answer` event carries the response in the shape `ans` uses, with `correct: true`, and the correct state is shown.
2. **Wrong answer:** `correct: false`, and each wrong and right part is marked.
3. **Locked after answering:** further input changes nothing and emits no second `answer`.
4. **Restored:** mounted with `restored: true` and a saved `res`, it shows the answered state and emits no `answer`.
5. **Restored with nothing saved:** it stays unanswered.

Component-specific behaviour to include:

| Component | Also test |
|---|---|
| `ChoiceExercise` | single and multiple selection, deselection, image options |
| `GapExercise` | returning a placed token to the pool, correct text shown in wrong slots, the score summary |
| `BinsExercise` | returning a placed token, the score summary |
| `SortExercise` | the order submitted after a reorder |
| `SelectExercise` | correct, wrong and missed words |
| `MatrixSingleExercise` | finishing only when every row has a choice |
| `MatrixMultiExercise` | column names saved in canonical order, rows with no choice |
| `ClozeTextExercise`, `ClozeTableExercise` | opening, closing and choosing from a dropdown |
| `BowtieLayout` | the two-per-branch limit, deselection |

Drag-and-drop gestures are not simulated. Tests use the click paths, or update the `VueDraggable` model directly.

## Resume tests

For `showSlides` (`quiz/slideDispatcher.ts`), check which slide reaches the slide store in each state:

| Saved data | Expected |
|---|---|
| None | first slide |
| Last save answered, not continued | the following slide |
| Last save not answered | the same slide, marked restored, with `cont` and `res` copied from the save |
| Course finished | quiz marked complete |

`current()` cannot be reached from `showSlides` and is not tested.

## E2E reload test

In a new spec against the `test` course:

1. Answer an exercise and reload before Continue: the same slide shows the same answer and marking.
2. Continue, then reload: the next slide shows, and it is unanswered.

## Defects found

If a test exposes a defect, fix it in this epic when the fix is confined to the file under test, and record it in `DEC-024.jsonl`. Otherwise record it there and raise it with the owner. Do not write a test that asserts wrong behaviour.

## Success Criteria

- The coverage report lists every source file in scope, including untested ones.
- Each of the ten components has at least 85% line coverage.
- `slideDispatcher.ts` has at least 90% line coverage.
- All-source line coverage is at least 75%.
- `vitest.config.ts` sets `coverage.thresholds` for lines and branches, and `package.json` `quality.coverage.threshold` matches the lines value. Each floor is the measured result rounded down, less 2 points.
- `make` fails when coverage is below a floor.
- `make` and `yarn test:e2e` pass.

## Testing

This epic is test work. The surfaces are the ten exercise components at component level, course resume at unit level, and reload-and-resume at e2e level.
