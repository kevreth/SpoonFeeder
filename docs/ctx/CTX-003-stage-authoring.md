---
title: "CTX-003: Authoring an info stage"
updated: "2026-12-08"
relevant_to: "PRD-013"
---

A stage is a canvas scene shown above the info card. It stays on screen across consecutive info slides that name it, and each slide moves it to a new state. Whether a stage is worth building is decided by the four tests in the Animation section of CTX-002 (removal, meaning, continuity, content dependence).

## Files

In `course.yml`:

```yaml
stages:
  timeline: stage.timeline.ts     # module file in the course folder; the name must be stage.<name>.ts
...
- type: info
  stage: timeline/intro           # <stage id>/<state name>
  txt: ...
```

## Module

The default export is a `StageModule` (`src/ts/main/stage/types.ts`):

| Field | Meaning |
|---|---|
| `aspect` | Supported width/height range of the canvas; outside it the stage is hidden |
| `minWidth` | Narrowest canvas on which the labels fit |
| `def` | Every animatable scalar and its resting value |
| `rate`, `lin` | Easing rate per scalar (default 2.4 per second), or a linear speed |
| `states` | Named states: `targets` (omitted scalars return to `def`) and an optional `enter` |
| `draw(c, k, state, t, view)` | Draws the frame from the scalars `k` and the view only |

Rules for `draw`:

- Everything that moves is a scalar. `draw` owns no timers and reads no globals.
- Lay out from `view.w` and `view.h`; do not assume a fixed frame.
- Draw labels with `labeller(c, view)`. It enforces the minimum text size and drops a label that would collide, so draw the most important labels first.
- Use `later` inside `enter` for staggered arrivals; the engine cancels them on the next slide.

A minimal module:

```ts
import type { StageModule } from '../../ts/main/stage/types';
import { dot, labeller, rect } from '../../ts/main/stage/helpers';

const stage: StageModule = {
  aspect: { min: 1.5, max: 4 },
  def: { x: 0.1 },
  states: { start: { targets: {} }, end: { targets: { x: 0.9 } } },
  draw(c, k, _state, _t, view) {
    rect(c, 0, 0, view.w, view.h, '#0f1530');
    dot(c, k.x! * view.w, view.h / 2, 8, '#f2c14e');
    labeller(c, view)('moving', k.x! * view.w, view.h / 2 - 20);
  },
};

export default stage;
```

## Content rule

The text card must remain the complete statement: a stage adds no fact the text does not give. The canvas is hidden from screen readers.

## Behaviour to expect

- The first view animates in; a reload draws the state at once.
- A question between two stage slides does not reset the scene; a new lesson does.
- With reduced motion, each state is shown complete.
- On phones in portrait, and on landscape screens under 500 px tall, the current history stages are hidden.

## Checks

`yarn test:unit` draws every state of every module at four screen sizes and fails on small or overlapping text, non-finite coordinates, an unknown state name or a binary import. It cannot judge whether the picture is good: look at it in the app.
