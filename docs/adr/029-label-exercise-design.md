---
title: "ADR-029: label exercise — ans as key and pool, numbered regions, HTML blanks over the overlay"
status: "Accepted"
date: "2026-12-06"
relates_to: "PRD-011-label-exercise.md"
---

## Context

PRD-011 adds a diagram-labeling exercise on top of the overlay introduced in PRD-010 (ADR-028). Three design questions had real alternatives: how labels are tied to blanks, where the label pool comes from, and how a blank is drawn and positioned.

## Alternatives Considered

**Tying labels to blanks**
- *Ordered `ans` matched to overlay document order, plus a separate `o`*: rejected on 2026-12-05. `o` and `ans` were redundant, and reordering shapes in the overlay file silently changed the answer key.
- *Region ids are the numbers 1..N and `ans[k-1]` answers region k (chosen)*: the key lives in the id, not the file order.

**Label pool**
- *Separate `o` list*: duplicates `ans`.
- *`ans` is the pool, optional `distractors` add extras (chosen)*: how `gap` already works; distractors need no new answer shape.

**Drawing blanks**
- *Re-use the overlay `<svg>` shapes as drop targets*: exact geometry, but SVG elements cannot hold draggable HTML tokens or wrap text.
- *HTML boxes positioned over each region's bounding box (chosen)*: works with `vue-draggable-plus`, wraps long labels, and can be enlarged to a touch target.

## Decision

A `label` slide has `img`, `map`, `ans` (the label for each blank and the pool), and optional `distractors`. Overlay region ids must be exactly `1..N` with `N = ans.length`. Each blank is an HTML box centred on its region's bounding box, sized in percentages of the diagram so it scales, and never smaller than `--sf-min-touch`. The pool order follows `RANDOM`. Evaluation is `Evaluate.GAP` / `Result.CORRELATED`, so a slide is correct only when every blank is.

## Rationale

It reuses the existing multi-response machinery (saving, restore, review, schedule keys all treat `ans` and the response as `string[]`) and the PRD-010 overlay, and keeps the answer key independent of file layout.

## Consequences

- A blank covers the bounding box of its region, so non-rectangular regions are approximated. Regions must be a rect, circle, ellipse or polygon, with translate/scale/matrix transforms only; a path or a rotation is rejected with a message naming the region.
- Authors must number regions `1..N`; a mismatch fails at runtime with a message and in the course-content test.
- Wrong blanks display the correct label after answering, as `gap` does.
- Repeated labels in `ans` are allowed; the pool then holds duplicates.
- `label` is reviewable, keyed by `txt` like every other type.
