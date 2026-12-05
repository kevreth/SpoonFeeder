---
title: "PRD-010: Image Map Overlay — Decouple `imap` From SVG Internals"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-05"
status: "Complete"
priority: "1 — prerequisite for PRD-011 (label exercise)"
---

## Problem

The `imap` exercise (GitHub issue #226) finds its clickable regions inside the image itself. `ImapExercise.vue` injects the SVG into the page with `@tanem/svg-injector`, then selects every element with class `shape` and treats its `id` as the learner's answer. This has five costs:

- Every image must be an SVG that its author has edited to carry `class="shape"` and a unique `id` on each clickable element. An ordinary diagram cannot be used as-is.
- The exercise depends on the internal structure of each SVG.
- Raster images (PNG, JPEG) cannot be used at all.
- The SVG is injected by a third-party library, which is the only reason that dependency exists.
- The layout the label exercise needs (PRD-011: blanks in an overlay sitting exactly on top of a diagram) is impossible while regions live inside the image.

Eleven courses carry an `imap` entry, but only `test` is a real exercise; the other ten are empty placeholders pointing at a folder that no longer exists (see DEC-010). The migration surface is therefore a single exercise.

## Scope

**In scope:**
- A region overlay: a separate SVG layer, the same size as the image and scaled with it, containing the clickable regions. Each region carries an `id`.
- `img` accepts any SVG or raster image and is displayed as an ordinary image; the exercise no longer reads or modifies it.
- A new `map` attribute on `imap` slides that supplies the overlay, either inline in `course.yml` or as a path to a separate file.
- Migrating the existing `imap` exercise in `src/courses/test/` (and the template example) to the new format, and removing the old id-in-image mechanism.
- Removing `@tanem/svg-injector` if no other consumer remains.
- Updating the course template and schema documentation that describe `imap`.
- Accepting the overlay either as SVG markup or as a list of HTML-image-map-style areas, converted to one internal form.
- Minimal keyboard operation of regions: focusable, activated with Enter or Space, with an accessible name.

**Out of scope:**
- Tooling to generate or edit overlays. Authors use a third-party image-map or SVG editor; the course-creator's guide (see CTX-002) is the place to document one.
- Including `imap` in reviews. The review PRD §10 excludes it because it "requires original image context". That reasoning is revisited separately once the exercise is self-contained, and nothing here changes it.
- New answer semantics. The answer stays a single region id.
- Any change to the label exercise itself (PRD-011).

## Design

### Course YAML

```yaml
- type: imap
  txt: Choose the blue square.
  img: src/courses/test/imap.png      # any SVG or raster image
  map: src/courses/test/imap.map.svg  # or inline overlay markup
  ans: blue                           # a region id from the overlay
```

`txt`, `img` and `ans` keep their meaning. `map` is new and required.

### Overlay format

The overlay is an SVG document whose `viewBox` equals the image's own coordinate space (its pixel size for a raster, its `viewBox` for an SVG). Each clickable region is a shape element (`rect`, `circle`, `ellipse`, `polygon` or `path`) with a unique `id`. The renderer draws the image, then draws the overlay at the same size directly on top, and the two scale together.

Regions are invisible until the learner answers. After an answer the chosen region is marked correct or incorrect, as today.

`map` also accepts a list of HTML-image-map-style areas (`shape` plus `coords`, the format most online generators output). It is converted to the same overlay internally, so rendering, scoring and tests share one path. See Decisions below.

### Behavior preserved

The saved response is the clicked region id (a string), compared with `ans` using the existing `Evaluate.SIMPLE` and `Result.SIMPLE` strategies. Because the stored value does not change, existing learners' saved `imap` answers stay valid and the replay snapshot is unaffected. Restore after reload works as in the current component (`restored`).

### Architecture

- `ImapExercise.vue` renders an `<img>` plus the overlay, and no longer calls `SVGInjector`.
- `slideTypeImap.ts` gains the `map` property, and `SlideInterface` gains the matching field.
- The overlay file must be available offline like every other course asset. How course assets are bundled (the custom plugin in `quasar.config.cjs`) and how `img` paths are resolved today must be confirmed in the first task, and `map` files handled the same way.
- No new storage keys, schemas or migrations.

### Decisions

Resolved with the owner on 2026-12-05 and logged in `DEC-010.jsonl`.

1. **Overlay format.** Accept both an SVG overlay (as issue #226 specifies) and an `<area>`-style list. The list is converted to the overlay form internally.
2. **Legacy support.** Remove the old id-in-image mode entirely after migrating the existing exercise. Everything is in this repository, so there are no outside courses to break.
3. **Accessibility.** Include a minimal keyboard version: regions are focusable with Tab, activate on Enter or Space, and take an accessible name from an optional name on each region.

## Success Criteria

- An `imap` exercise using a raster image and an overlay renders and can be answered correctly and incorrectly.
- An `imap` exercise using an unmodified SVG (no `class` or `id` edits) renders and can be answered.
- The overlay stays aligned with the image at different container widths.
- The `test` course exercise and the `template` example use the new format, the empty placeholders are removed, and none depends on `class="shape"` inside an image.
- `@tanem/svg-injector` is no longer imported anywhere (and is removed from `package.json` if nothing else uses it).
- An `imap` exercise whose `map` is an `<area>`-style list renders and scores the same as one whose `map` is an SVG overlay.
- Every region can be focused with Tab and activated with Enter or Space, and exposes an accessible name.
- Saved `imap` answers recorded before this change still restore and score correctly, and the differential replay snapshot shows no deviation.
- `make` passes.

## Testing

- Overlay parsing and validation: missing `map`, duplicate region ids, an `ans` that matches no region, inline versus file overlays.
- Region selection and evaluation, including correct and incorrect marking after an answer.
- Restore after reload, including a response saved before this change.
- Conversion of `<area>` lists (rect, circle and polygon) to the overlay form, including malformed input.
- Keyboard operation: tab order, Enter and Space activation, and accessible names.
- Component rendering with SVG and raster images, and overlay alignment under resizing.
- End-to-end coverage of an `imap` answer in the `test` course, with selectors kept in lockstep (ADR-022).
- Differential replay snapshot comparison (ADR-015).
- Course-content tests that every shipped course's `imap` exercise loads with the new format.
