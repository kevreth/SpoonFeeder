---
title: "PRD-025: CDL Courses — One per State, Composed from Shared Material"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-14"
status: "Active"
priority: "3 (new content)"
---

## Problem

We hold the Commercial Driver's License (CDL) manuals for 50 states, DC and Puerto Rico, converted to Markdown, but SpoonFeeder has no CDL course. The intention is one course per state, with common assets shared.

The manuals overlap heavily. In the median manual, 83% of the paragraphs over 200 characters appear verbatim (ignoring case and punctuation) in at least nine other states. Writing 52 independent courses would mean maintaining the same questions up to 52 times. SpoonFeeder has no way to share material between courses: each course is one self-contained `course.yml`.

## Source material

- Converted manuals: `~/library0/temp0/kav/spoonfeeder/cdl/data/<state>.cdl/`, 257 MB with about 4,350 images. `AGENTS.md` there describes the layout.
- Scripts that build it: the `spoonfeeder/cdl` repo. Its `data` symlink points to `~/temp0/...`, which does not exist.
- Images are already deduplicated: file names are unique, and manuals refer to each other's folders.
- Overlap varies from 0% to 98%. DE, NV, PR (0%), LA (1%), CA (18%) and MD (21%) are outliers whose cause has not been examined.
- Some links in `cdl/links.yml` point to a third-party mirror (`driving-tests.org`) rather than the state.

## Scope

In:

- A way to compose a state's course from shared material plus that state's additions, replacements and removals.
- One shared folder for CDL images.
- A validator check for images named by AsciiDoc `image` macros.
- One pilot course, Washington, covering the air brakes section (shared) and one module of Washington licensing rules (state-specific).

Out:

- The other 51 courses, and the rest of the manual. A later epic covers them once the pilot shows the mechanism works.
- Changes to the app's loader, exercise types or saved-data format.
- Automatic generation of questions from the manuals.
- Fixing the `cdl` repo.

Washington was picked because its overlap (77%) is near the middle and its manual comes from the state's own site. The pilot state can be changed before content work starts.

## Design

See [ADR-034](../adr/034-shared-course-material.md). In short, a script composes each state's `course.yml` ahead of time, and the app loads it like any other course.

```
src/courses/
  cdl.common/            # no course.yml, so it is not a course
    common.yml           # shared units, lessons, modules
    images/
  cdl.wa/
    overlay.yml          # what Washington adds, replaces or removes
    course.yml           # generated; committed; never edited by hand
```

An overlay names divisions by their `name` path and slides by their `txt`, which is already a slide's identity in saved data, so no author IDs are introduced. It can:

- add a unit, lesson, module or slide,
- replace one,
- remove one.

Composing fails, naming the target, if an overlay refers to something `common.yml` does not contain. A change to shared text must not silently drop a state's override.

## Licensing

The manuals are derived from the AAMVA CDL model manual. Whether we may reuse its images and wording has not been established. Questions are written in our own words, and no manual image is added to the repository until the owner confirms reuse is allowed.

## Success Criteria

- `cdl.wa` appears in the course list and can be completed in the app.
- Its `course.yml` is produced entirely from `common.yml` and `overlay.yml`, and a test fails if the committed file differs from a fresh composition.
- Changing a shared question changes the Washington course after recomposing, with no edit under `cdl.wa/`.
- The overlay exercises all three operations.
- An overlay target that does not exist fails composition.
- The validator reports a missing image named by an `image` macro.
- Every existing course still passes validation, and `make` passes.

## Testing

- Unit tests for composition: each operation at each level, and each way it can fail.
- A test that committed `course.yml` files match their sources.
- Unit tests for the new validator rule.
- The existing all-courses validation covers the generated course.
- A manual run through `cdl.wa` in the browser, including an image from the shared folder.
