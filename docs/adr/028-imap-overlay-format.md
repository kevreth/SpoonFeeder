---
title: "ADR-028: imap overlay — separate overlay, SVG or area-list `map`, id-in-image removed"
status: "Accepted"
date: "2026-12-05"
relates_to: "PRD-010-imap-overlay.md"
---

## Context

`imap` exercises required the clickable regions to live inside the image itself: an SVG whose shapes carried `class="shape"` and an `id`, injected into the page by `@tanem/svg-injector`. That ruled out raster images, forced authors to edit their artwork, and made the layout PRD-011 needs (blanks sitting on top of a diagram) impossible. The `map` format chosen here is also the one `label` will reuse.

## Alternatives Considered

**Overlay format**
- *SVG overlay only*: matches issue #226 and is simple, but most online image-map generators emit HTML `<area>` lists, which authors would have to hand-convert.
- *`<area>` list only*: familiar, but cannot express anything beyond rect, circle and poly, and has no coordinate space of its own.
- *Both, converted to one internal form (chosen)*: one renderer and one validator; the list is a convenience layer.

**Legacy id-in-image mode**
- *Keep it alongside the new mode*: no migration, but two code paths, the injector dependency, and ambiguity about which applies.
- *Remove it (chosen)*: the only real exercise was in `test`; the other ten were empty placeholders pointing at a folder that no longer exists, so nothing outside the repository could break.

**Rendering**
- *Image-map `<map>`/`<area>` elements*: native, but do not scale with a responsive image and cannot be styled for correct/incorrect feedback.
- *`<img>` plus an absolutely positioned `<svg>` with a shared `viewBox` (chosen)*: scales with the image, styleable, keyboard-focusable.

## Decision

An `imap` slide has `img` (any image), `map`, and `ans` (a region id). `map` is a path to an SVG file, inline SVG markup, or a list of `{id, shape, coords, name?}` areas. Every form is converted to an `Overlay` (viewBox plus regions) in `imapOverlay.ts`. The component renders `<img>` with the overlay `<svg>` stretched over it. The old mechanism and `@tanem/svg-injector` are removed.

## Rationale

One internal form keeps the renderer, validation and the future `label` exercise common. Overlay SVG and area lists cover both hand-authored and generated maps. Only geometry attributes are copied from author SVG, so an overlay cannot inject styles or handlers.

## Consequences

- Authors supply a second file (or inline markup) but never edit their image.
- Area-list coordinates are in the image's pixel size, so they need an image with an intrinsic size; an SVG image without one needs an SVG overlay. The component reports this at runtime.
- Bad maps surface to the learner as a message, and a course-content test catches them at build time.
- Region ids and the `imap-region-<id>` `data-cy` hooks are the contract for e2e specs (ADR-022).
- Saved answers (the region id) are unchanged, so existing progress restores.
