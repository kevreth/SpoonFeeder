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
- Distractor labels: the pool may contain more labels than blanks.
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
  img: src/courses/anatomy/heart.svg   # any SVG or raster image
  map: src/courses/anatomy/heart.map.svg
  o: [Aorta, Left ventricle, Right atrium, Vena cava, Pulmonary vein]
  ans: [Aorta, Left ventricle, Right atrium]
```

- `o` is the pool of labels offered, including any distractors.
- `ans` lists the correct label for each blank, in the order the blanks appear in the overlay document. Both fields already exist on `SlideInterface`, and `ans` already allows `string[]`.
- `img` and `map` follow PRD-010. Each region in the overlay is one blank.

### Presentation

- The label pool sits across the top of the exercise, as the issue describes, and wraps on narrow screens. Its order follows the course-wide `RANDOM` setting, as for `mc`, `ema` and `vocab`: shuffled when it is on, authored order otherwise.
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

1. **Answer shape.** An ordered `ans` list matched to blanks in overlay document order, the same shape as `gap`. Saving, restore, review and spaced review work unchanged. The known weakness is that reordering regions in the overlay silently changes the answer key; validation catches a wrong count but not a reorder, so authors must keep the overlay order stable.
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

- Slide model: parsing `img`, `map`, `o` and `ans`, validation of a blank count that does not match `ans`, and `ans` entries missing from `o`.
- Evaluation: all blanks correct, one wrong, distractors placed, blanks left empty.
- Placement behavior: drag, click-to-place, swap, return to the pool, and the remaining counter.
- Restore after reload and `Result.CORRELATED` round-tripping.
- Review and spaced-review integration: eligibility, scoring and key stability.
- Component rendering at multiple widths with SVG and raster diagrams, including small-touch-target handling.
- End-to-end coverage of a full `label` answer in the `test` course, with selectors kept in lockstep (ADR-022).
- Differential replay snapshot comparison (ADR-015).
