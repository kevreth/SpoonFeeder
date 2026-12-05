---
title: "PRD-011: Diagram Label Exercise (`label`)"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-05"
status: "Blocked"
priority: "2 — blocked by PRD-010 (image map overlay)"
---

## Problem

SpoonFeeder can ask a learner to fill blanks in a sentence (`gap`) or click a region of an image (`imap`), but it cannot ask them to place names on a diagram. Labeling a diagram is a core retrieval task in anatomy, circuits, architecture diagrams, maps and process flows (GitHub issue #208), and it exercises the visual side of what the learner has been taught. CTX-002 grounds SpoonFeeder's retrieval practice in the testing effect, and its reuse of a recurring visual in dual-coding theory (Paivio). A labeling exercise retrieves the association between a term and a place in a visual, which none of the current types does.

## Scope

**In scope:**
- A new exercise type `label`: a diagram with blank slots at fixed positions, and a pool of draggable labels. The learner places labels into the blanks.
- Blank positions defined by the same region overlay as PRD-010, supplied through the `map` attribute.
- Drag-and-drop placement, plus click-to-place as a non-drag alternative, matching what `gap` offers.
- Optional distractor labels: an optional `distractors` list adds extra labels to the pool that are never correct.
- Per-blank correct and incorrect feedback after the answer, and restore after reload.
- Including `label` in review sessions and spaced review.
- One working example in the `test` course, and documentation in the course template and schema.

**Out of scope:**
- Defining the overlay format. That is PRD-010, and this epic reuses it.
- Authoring or editing tools for diagrams and overlays.
- Free-text labels. Learners choose from the offered labels.
- Partial-credit scoring beyond per-blank correctness, which is how `gap` already scores.
- Adding `label` to CTX-002 (the pedagogy writeup). That waits until a real course, not just the test-course example, uses the type.
- Hiding the diagram's own printed labels automatically. Authors cover them with opaque blanks, as in the design below.

## Design

### Course YAML

```yaml
- type: label
  txt: Label the parts of the heart.
  img: src/courses/anatomy/heart.svg           # any SVG or raster image
  map: src/courses/anatomy/heart.map.svg
  ans: [Aorta, Left ventricle, Right atrium]   # ans[k-1] labels region k
  distractors: [Vena cava, Pulmonary vein]     # optional extra labels, never correct
```

- `ans` lists the correct label for each blank. It is also the pool of labels to place, exactly as in `gap`, where the pool is built from `ans`, so there is no separate options list. `SlideInterface.ans` already allows `string[]`.
- `distractors` is optional and new on `SlideInterface`. Its entries join the pool but are never correct, and none may equal an `ans` entry.
- `img` and `map` follow PRD-010. Each region in the overlay is one blank. For `label` the region ids are the numbers `1` to `N`, where `N` is the length of `ans`, and `ans[k-1]` is the answer for region `k`. The order of regions within the overlay file does not matter.
- Validation rejects region ids that are not exactly `1..N`, a region count that differs from the length of `ans`, and a distractor equal to an `ans` entry.

### Presentation

- The label pool sits across the top of the exercise, as the issue describes, and wraps on narrow screens. Its order follows the course-wide `RANDOM` setting, as for `mc`, `ema` and `vocab`: shuffled when it is on, otherwise `ans` order followed by the `distractors`. With the setting off, that order reveals the answer order and which labels are distractors, as `gap` already reveals its answer order.
- The diagram is drawn with the overlay exactly on top at the same size. Each blank has an opaque background so it is visibly a drop target and covers any printed label in the diagram.
- A blank holds one label. A placed label can be moved to another blank or returned to the pool. What happens when a label is dropped on an occupied blank (swap, or return the previous label to the pool) should match `GapExercise.vue`, which is confirmed in the first task.
- A remaining-labels counter and a feedback summary follow the pattern of `GapExercise.vue`.
- Blanks need a minimum touch size on small screens, so very small regions are enlarged to a usable drop target without moving their position.

### Evaluation

`Evaluate.GAP` (one boolean per blank) and `Result.CORRELATED` (element-wise comparison), the same strategies `gap` uses. A slide is correct only if every blank is correct, which matches how the review and spaced-review code already classify multi-response exercises.

### Architecture

Following the "Adding a New Exercise Type" structure in `CLAUDE.md`:
- `slideTypeLabel.ts` (the slide model) and `factoryLabel.ts` in `src/ts/main/slidetype/types/label/`.
- `LabelExercise.vue` in `src/vue/components/exercise/`, built on `vue-draggable-plus` like `GapExercise.vue` and sharing the overlay renderer introduced in PRD-010.
- Registered in `slideFactory.ts`, `exerciseComponents.ts` (which also serves `ReviewSession.vue`) and the `slidetype/index.ts` barrel.
- `label` added to `REVIEWABLE_TYPES` in `reviewTypes.ts`. Review and schedule keys use the slide's `txt`, as for every other type, so no new key scheme is needed.

### Decisions

Resolved with the owner on 2026-12-05 and logged in `DEC-011.jsonl`.

1. **Answer shape.** Revised 2026-12-05, superseding the first decision. `ans` is the list of correct labels and is also the pool, with no separate `o`, matching `gap`. An optional `distractors` list adds never-correct extras. Blanks are tied to answers by number: overlay region ids are `1..N` and `ans[k-1]` answers region `k`, so reordering regions in the overlay file cannot change the answer key. This replaces the earlier design, an ordered `ans` matched to overlay document order alongside a separate `o`, in which `o` and `ans` were redundant and the key depended on file order. Saving, restore, review and spaced review still work unchanged, because `ans` and the saved response remain `string[]`.
2. **Review inclusion.** Include `label` in review sessions and spaced review. The first implementation task that touches review confirms the renderer handles it, and falls back to exclusion if it does not.
3. **Pool order.** Follow the `RANDOM` setting.
4. **CTX-002.** Add `label` to the retrieval techniques only when a real course uses it, citing that course as evidence.

## Success Criteria

- A learner can drag labels onto blanks over a diagram, submit, and see each blank marked correct or incorrect.
- A learner can do the same without dragging, using click-to-place.
- Distractor labels never count as correct, and a slide is scored correct only when every blank is correct.
- The answer is restored after a page reload.
- `label` exercises appear in reviews and spaced reviews and are scored like other multi-response types.
- The overlay stays aligned with the diagram at different container widths and on touch screens.
- The `test` course contains a working `label` example, and the course template documents the type.
- The differential replay snapshot is unchanged except for any new test-course exercise, and `make` passes.

## Testing

- Slide model: parsing `img`, `map`, `ans` and `distractors`; validation of region ids that are not exactly `1..N`, a region count that differs from `ans`, and a distractor equal to an `ans` entry; and an overlay whose regions are reordered still scoring correctly.
- Evaluation: all blanks correct, one wrong, distractors placed, blanks left empty.
- Placement behavior: drag, click-to-place, swap, return to the pool, and the remaining counter.
- Restore after reload and `Result.CORRELATED` round-tripping.
- Review and spaced-review integration: eligibility, scoring and key stability.
- Component rendering at multiple widths with SVG and raster diagrams, including small-touch-target handling.
- End-to-end coverage of a full `label` answer in the `test` course, with selectors kept in lockstep (ADR-022).
- Differential replay snapshot comparison (ADR-015).
