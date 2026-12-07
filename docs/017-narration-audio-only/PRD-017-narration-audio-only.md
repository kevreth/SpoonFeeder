---
title: "PRD-017: Narration Mode 3 — Audio-Only Instruction for Blind Learners"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-07"
status: "Deferred"
priority: "3 — a requirement for every course; depends on PRD-014 and PRD-018"
---

## Problem

A blind learner needs to complete any course without seeing the screen. Screen readers help, but SpoonFeeder's exercise types (sort, gap fill, imap, label, vocab) are visual, and slide text includes math, code and tables that do not read well aloud. The owner requires that **every course support audio-only access**, so this is not an optional mode for a few courses: it applies to all of them, including the existing ones.

## Scope

**In scope:**
- The `AUDIO` value of the `access` enumeration (PRD-014), a learner setting no course can override.
- Two ways to use it, chosen by the learner: **screen-reader mode**, where the app exposes correct text, roles and focus and the learner's own screen reader speaks them, and **app-narrator mode**, where the app's narrator speaks and its large click areas are the interface. The two do not speak at once.
- An audio-only form for **every exercise type** (see Design); the mode does not ship until all have one.
- **Required spoken forms** for math, code and tables: an inline marker (PRD-014) must supply the spoken form of each; unmarked math, code or tables are a defect.
- Support for all four course types.
- Large click or tap areas, keyboard and switch access.
- A spoken description of the current position and available actions on request.
- Audio as needed under ADR-032: `AUDIO` access always needs audio; screen-reader mode needs none.

**Out of scope:**
- Braille output beyond what a screen reader and braille display provide (`TACTILE`, PRD-014).
- Speech recognition.
- Automatically converting existing courses. Authors mark the math, code and tables, and the descriptions of images, themselves.
- Legal advice. The requirement is the owner's; WCAG is the technical benchmark to be confirmed when the check is written.

## Design

**Requirement and enforcement.** Every course must support `AUDIO`. A check runs on every course and fails the build for any course that has an exercise type with no audio form, an unmarked math, code or table, or an image-based exercise with no description. Existing courses fail until they are fixed, so the retrofit of every existing course is part of this epic's scope, and the check can only be switched on in a release in which all courses pass; until then it is built and run in report mode. The retrofit is large (the `nclex-rn` course alone has about 1,900 exercises and 1,200 info slides) and is the main cost of the epic.

**Screen reader or app narrator.** A learner setting selects the mode. In screen-reader mode the app's narrator is off and the markup does the work; in app-narrator mode the page is operated through large regions and the narrator speaks everything. The two never run together.

**Audio-only forms (proposed; to be confirmed with blind testers where available).**

| Type | Audio-only form |
|---|---|
| `info` | Narrated; Continue is a large region and a key |
| `bool` | Two large regions, true and false, spoken, plus keys |
| `mc` | Options spoken in order; select by region or number key |
| `ma` | As `mc`, toggling each option, with a confirm region |
| `select` | As `mc` or `ma` by its answer count |
| `gap` | Keyboard entry with each character spoken back, and a choice fallback where options are available; the author can supply a spoken form for the blank |
| `sort` | Items spoken in a list; the learner picks them one at a time into position, with the current order read back |
| `vocab` | Terms and definitions spoken; the learner pairs them by selecting one then the other, with matches confirmed aloud |
| `imap`, `label` | The course supplies a text description of each region; the exercise is asked as a choice among the region descriptions |

**Language courses.** Listening and speaking modules stay; reading and writing modules are converted to audio-only forms (spelling aloud, spoken choice). Speaking modules are deferred (PRD-016).

**Position and help.** A control speaks where the learner is (course, unit, lesson, module, slide) and what actions are available.

### Spoken forms for both listening modes

A screen reader ignores `data-say`, and the app narrator ignores `aria-label`, so a spoken form must reach both. The author writes it once, as `data-say` (CTX-004). At render time the page also exposes the same words to assistive technology, by giving the marked span `role="math"` (for formulas) or `role="img"` (for code and other marked spans) with `aria-label` set to the spoken form, so the visible text is not read twice. `aria-label` is not the authoring syntax: it is unreliable on generic elements and the narrator cannot tell it from an interface label. Both modes therefore speak identical words for the same content. The course check (below) fails a marked span that does not render with its accessible name.

## Success Criteria

- One lesson of each course type can be completed with the display covered, in both screen-reader and app-narrator modes.
- Every exercise type has an audio-only form before the mode ships.
- The build fails for a course with an unmarked math, code or table, an exercise type with no audio form, or an image-based exercise with no region descriptions.
- The two modes never speak at once.
- No accessibility claim is made beyond what has been checked; user testing with blind learners is best effort and not a release gate, so claims read "built to the standard, not user-tested" until it happens.

## Testing

- Unit tests for the course check (each failure above), the audio-only interaction mapping for every type, and the spoken-position logic.
- Component tests with a fake narrator for the large-region interface and keyboard operation.
- A manual run with a screen reader, on and off, and with the app narrator.
- User testing with blind learners is best effort.

## Resolved questions

1. Every course must support audio-only access.
2. Both screen-reader mode and app-narrator mode are offered, chosen by the learner.
3. Math, code and tables require authored spoken forms; unmarked content fails the build.
4. The build fails for every non-conforming course once the check is on; the check runs in report mode until all courses pass.
5. The mode ships only when every exercise type has an audio form.
6. User testing is best effort, with no gate.

## Open questions

1. Is the proposed audio form of each exercise type right? In particular `gap` (typed entry versus choice), `sort` and `vocab` (selection sequences) need confirmation, ideally from a blind learner.
2. How is the retrofit of the existing courses staffed and sequenced, given its size?
