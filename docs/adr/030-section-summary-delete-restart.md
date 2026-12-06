---
title: "ADR-030: Section summary, Delete and Restart"
status: "Accepted"
date: "2026-12-06"
relates_to: "GitHub issue #117"
---

## Context

Issue #117 asks for a summary overlay opened from the "S" link on a Progress row (course, unit, lesson or module), showing an evaluation limited to that selection and two actions: DELETE (remove the data from the data store) and RESTART (start the section over), both only for completed sections.

Three facts in the existing code shape the design:

- **Progress is one position.** Saved answers are an ordered list keyed by slide `txt`, and the course resumes after the *last* record (`getQuizState`, `SaveDataDispatcher`). There is no per-section state.
- **Score lines cannot tell "complete".** `ScoreProcessor` counts only answered questions, so `complete` always equals `count`.
- **The Progress overlay never rendered its table.** `DropList` bound `v-model` (`modelValue`) while `OverlayTable` takes `showOverlay`, so `ProgressTable` (and every S link) was unreachable. Fixed with `v-model:showOverlay`.

## Alternatives Considered

1. **RESTART removes only the section's records.** Simple, but the course still resumes after the last record, so the "restarted" section is never revisited.
2. **RESTART removes the section and everything after it.** The last remaining record is then the slide before the section, so the course resumes at its start. Destroys later progress.
3. **Track a per-section resume pointer.** Would let RESTART keep later answers, but adds a second source of truth to storage and every dispatcher.
4. **DELETE also reloads the page.** Safe against stale in-memory state, but closes the overlay on every delete.

## Decision

- **DELETE** removes only that section's records and keeps the learner's place. The loaded slides' in-memory answers are cleared too, and the overlay refreshes in place.
- **RESTART** removes the section's records and every later one (option 2), then reloads the page. The confirmation says "and in every later section" when there are later sections.
- Both need a confirmation step and are enabled only when every slide in the section has a saved record and the last was continued past.
- A save key shared with a slide outside the removed range (titles are the key) is left alone.
- `getQuizState` also returns END when the last saved slide is the final slide, because a deleted middle section leaves fewer saves than slides and the old `slides.length === saves.length` test would crash.
- `JsonProcessor` records each division's slide range (`SectionRange`, same path indexes as `SummaryLine.path`); `Json` holds them with the slides.

## Rationale

Option 2 matches how the app really tracks progress without a second source of truth. The destructive part is stated in the confirmation. DELETE can stay in place because the position is unchanged.

## Consequences

- Restarting an early section discards later answers; the learner is warned first.
- Review schedule entries and the highest-reached marker are not touched by either action: they are the review system's own record, and re-answering does not recreate an existing schedule entry.
- Deleting a middle section leaves a gap that the summary shows as incomplete; the course does not send the learner back to it.
