---
title: "PRD-009: Mastery View — Per-Lesson and Per-Unit Progress in the Review Menu"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-01"
status: "Complete"
priority: "Medium — surfaces the schedule PRD-007 already stores"
---

## Problem

PRD-007 tracks every exercise on a six-box ladder and derives "mastered" (box 5 with a streak of at least 2), but the learner can only see two things: how many items are due, and the most recent score of each review. Nothing answers "how well do I actually know Unit 2?" A learner finishing a lesson has no sense of which lessons are solid and which are shaky, so they cannot choose what to review except by launching reviews blind. The data to answer the question is already stored in `srs_<course>`; it is simply not shown.

## Scope

**In scope:**
- A per-scope progress summary in `ReviewMenu` for each lesson and unit row, and one for the whole course, built from the existing schedule.
- A fixed set of progress buckets per exercise: not started, learning, getting comfortable, mastered.
- A per-scope count of items due now.
- Only completed (unlocked) scopes show progress; locked scopes keep today's locked presentation.
- Accessible text alternatives for every visual element.

**Out of scope:**
- Any change to the ladder, intervals, mastered rule, keys, or the `srs_<course>` schema (ADR-027). No new stored data; everything is derived on read.
- A per-item list of exercises and their boxes.
- Launching a review limited to one scope's due items (see Future Considerations).
- Streaks, points, badges or other gamification beyond what `docs/prd.gamification.md` already allows.
- NGN item types (PRD-004 types are not reviewable), cross-device sync (ADR-004), changes to course YAML (ADR-026).

## Terminology

The review menu groups exercises by **lesson** and **unit**. The course tree also has a literal `module` division level that the review boundary map passes through without producing a scope. In this PRD "module" in the title and in learner-facing discussion means the scopes the menu already shows (lesson, unit, course). No new grouping is introduced. The decision is recorded under Decisions.

## Design

### Derived metric

For a scope, the **items** are the schedulable exercises it contains: every reviewable exercise (review PRD §10A.1) plus every term of a vocab list with at least four entries, keyed exactly as in ADR-027 (`txt`, or `vocab:<term>`). Duplicate keys count once. Items come from the full (not only unlocked) key index so the denominator is stable across unlocking, but only unlocked scopes are displayed.

Each item falls into exactly one bucket, decided from its `ScheduleEntry` in `srs_<course>`:

| Bucket | Rule | Learner-facing label |
|---|---|---|
| Not started | no entry | "Not started yet" |
| Learning | entry exists, `box` 0–2 | "Learning" |
| Getting comfortable | `box` 3–4, or `box` 5 with `streak` below the mastered threshold | "Getting comfortable" |
| Mastered | `isMastered(entry)` (box 5 and streak ≥ 2) | "Mastered" |

The bucket rule is a pure function of the entry; the thresholds live in `scheduleLadder.ts` next to the ladder constants so there is one place to tune them.

Per scope the view computes `{ total, notStarted, learning, comfortable, mastered, due }`. `due` counts items in the scope that are in the Due pool (same predicate as PRD-007: due on or before now, live, unlocked, not answered today). The sum of the four buckets equals `total`.

Scope membership uses the same boundary map and pool extraction the review menu already uses (`buildBoundaryMap`, `extractPool`). Each scope is indexed independently from its own pool, so a unit or the course covers the union of its lessons' items. A unit's counts equal the sum of its lessons' counts unless the same key appears in two lessons, in which case it counts once per scope. The exact extraction call that yields a scope's own items (focused versus cumulative) is confirmed in the first implementation task.

### Presentation

- Each unlocked lesson and unit row in `ReviewMenu` gets a single segmented bar (four segments in bucket order) and one line of text, "12 of 20 mastered". A scope with `due > 0` also shows "3 ready for another look", matching the Due row's existing copy.
- The course row sits at the top with the same treatment.
- Colour is never the only signal: segments have distinct patterns or are paired with the text line, and the bar exposes the four counts through an `aria-label`.
- A scope with `total` of zero (no reviewable items, for example an info-only lesson) shows no bar.
- A scope the learner has unlocked but not yet answered anything in shows the bar as entirely "Not started yet" with the text "Not started yet".
- Copy follows `docs/prd.gamification.md`: neutral and encouraging, no punitive wording, no red/failure framing for the learning bucket.
- All new elements carry `data-cy` selectors, kept in lockstep with the e2e spec (ADR-022).

### Freshness

`ReviewMenu` is a modal overlay that reads its state once when it opens, and nothing is answered while it is open, so the summary is computed from the stored schedule and the current highest-reached index each time the menu opens. It is derived, never persisted, and cheap (a few pool traversals and one pass over the schedule). No subscription or memoisation is needed (DEC-009).

### Architecture

- New pure module `src/ts/main/review/masteryView.ts`: `bucketFor(entry)`, `computeMastery(store, scopeKeys, now, offset)`, and a per-scope rollup. No storage or DOM access, injected clock and timezone offset like `dueReview.ts`.
- `scheduleService.ts` gains `getMasteryByScope()` that assembles the schedule, boundary map and key indexes and returns a map keyed by scope key (`u0_l2`, `u1`, `course`; review PRD §14.4), omitting locked scopes.
- `ReviewMenu.vue` reads the map; a small presentational component `MasteryBar.vue` renders the bar and text. No other Vue changes.
- No new storage keys, schemas or migrations.

## Success Criteria

- Every unlocked lesson, unit and course row in `ReviewMenu` shows a progress bar and a text summary; locked rows are unchanged.
- For any scope the four bucket counts sum to its total, and (absent duplicate keys across lessons) a unit's counts equal the sum of its lessons' counts.
- After answering a review item correctly enough times to reach mastered, that scope's mastered count increments the next time the menu opens, without a reload.
- A missed item moves from its previous bucket to Learning (it resets to box 0, per ADR-027).
- Items removed from the course are not counted (orphans are ignored); duplicate keys count once.
- Per-scope due counts agree with the existing Due badge: the course row's `due` equals the badge count.
- No change to stored data: the differential replay snapshot is identical to the baseline.
- Bars have text and `aria-label` alternatives and do not rely on colour alone.
- `make` passes (lint, type-check, unit tests, coverage) and Cypress e2e passes.

## Testing

- Unit tests for `bucketFor` at every box boundary, including box 5 with streaks below and at the mastered threshold, and for entries missing from the store.
- Unit tests for `computeMastery`: bucket sums equal totals, lesson-to-unit-to-course rollups, vocab terms counted by `vocab:<term>`, duplicate keys counted once, orphan entries ignored, per-scope due counts equal the Due pool predicate, zero-item scopes, and timezone and clock injection for the due boundary.
- Equivalence test: the course scope's `due` equals `computeDueState().dueCount` for the same store.
- Component tests for `MasteryBar` (segments, text, `aria-label`, zero-item and all-not-started cases) and for `ReviewMenu` (bars on unlocked rows only, none on locked rows).
- e2e: answer items through a lesson and a review, open the menu and assert the lesson row's text and counts change; assert locked rows show no bar. Keep selectors in lockstep (ADR-022).
- Differential replay (ADR-015): snapshot before and after must be identical.

## Decisions

Settled with the owner on 2026-12-01 (also logged in `DEC-009.jsonl`):

1. **Grouping.** Use the scopes `ReviewMenu` already shows (lesson, unit, course). The course tree's `module` level is not surfaced; no new scope type or key format.
2. **Thresholds.** As specified in the bucket table: Learning is box 0–2, Getting comfortable is box 3–4 (or box 5 with a streak below the mastered threshold), Mastered is `isMastered` (box 5, streak ≥ 2). The display uses the stored mastered rule unchanged.
3. **Locked scopes.** No bar; locked rows keep today's presentation.

## Future Considerations

- "Review this lesson's due items" launched from a row, using the same Due selection restricted to one scope.
- Per-item drill-down listing the weakest exercises.
- Mastery for NGN item types once they are reviewable.
- A summary line on the course landing or end-of-course screen.
