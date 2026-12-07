---
title: "PRD-015: Narration Mode 1 — Pre-Literate Child Word Courses"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-07"
status: "Deferred"
priority: "5 — needs the CHILD course type and the narrator from PRD-014 and PRD-018"
---

## Problem

Children who cannot read yet cannot use a text-based course. They need to learn the spoken words for everyday objects, shapes and numbers from a screen that shows no text. This is a new kind of course, not an adaptation of the adult ones.

## Scope

**In scope:**
- The `CHILD` course type (PRD-014) and its display rules: no text is ever displayed, and each slide's picture fills the screen area.
- **Info slides** as one full-screen `svg=` picture whose `txt` is spoken and not shown, for example the word and a short sentence.
- **Questions** as the existing `mc` exercise: the `txt` is spoken and not shown, and every option is an `svg=` picture, exactly as the `test` course's "Choose the bus" question works today. There is no new exercise type.
- Pictures as SVG files in the course folder, referenced like existing `svg=` options. SVG is text, so the code-only rule is kept.
- Large tap targets, with Continue as an icon.
- Hidden navigation: the toolbar and menus are not shown in a `CHILD` course, and leaving the lesson needs a deliberate press-and-hold on a corner icon of a couple of seconds.
- Load-time checks for `CHILD` courses: only `info` and `mc` slides, and every `mc` option an `svg=` reference; anything else fails with an error naming the course, module and slide.
- Audio as needed under ADR-032: `CHILD` is needed at `STANDARD` and `AUDIO` access, never at `VISUAL` or `TACTILE`.

**Out of scope:**
- Any displayed text. Courses that teach children to read show text and are the `READING` type (PRD-020).
- Exercise types other than `mc`. Counting and dragging questions were considered and rejected as not feasible for this audience.
- Speech recognition, accounts, parental controls and progress reports.
- Adapting any existing adult course.
- Pre-literate deaf children, who are a known gap (PRD-014): a `CHILD` course depends on spoken words, and a course for them would need specialists.
- The content of the first course, which is chosen when it is written.

## Design

A `CHILD` course reuses the slide models. The differences are in how the display layer treats the course type:

1. **Display.** When `course_type` is `CHILD`, the text card is not rendered. An info slide renders its picture across the whole screen area, and an `mc` slide renders its options as large pictures filling the area, with no stem. The `txt` is passed to the narrator instead.
2. **Narration.** Narration is always on for `CHILD`: audio is needed at `STANDARD` and `AUDIO`, so the voice pack is bundled (ADR-032). The stem is spoken when the slide appears. It can be repeated by tapping the picture or an icon.
3. **Feedback.** A wrong answer replays the prompt and marks the right picture, without text. A correct answer plays a short confirmation.
4. **Settings.** The learner settings still apply: voice and speed, with `access` never overridden. Read-along does not apply because there is no text.
5. **Keys and review.** `txt` is unchanged as the save key, so progress and spaced review work as before.

## Success Criteria

- A complete lesson can be finished by a child who cannot read, and no slide displays text.
- Info slides show one picture across the screen and speak their `txt`; `mc` slides show only pictures and speak their stem.
- A `CHILD` course containing a slide type other than `info` or `mc`, or a text option, fails to load with a located error.
- A child cannot leave the lesson by tapping; a deliberate press-and-hold leaves it.
- No new exercise type or save-data change is introduced.

## Testing

- Unit tests for the `CHILD` load checks (allowed types, `svg=` options only) and for the display decisions per course type.
- Component tests for the full-screen info and `mc` layouts, the repeat control, and the press-and-hold exit.
- A manual check of tap-target size and picture legibility on a phone in both orientations.

## Resolved questions

1. The exercise form is the existing `mc` with `svg=` options and a spoken, undisplayed `txt`.
2. Info slides are one full-screen picture with a spoken `txt`.
3. The first course's content is left unspecified.
4. Leaving a lesson needs a deliberate press-and-hold.
