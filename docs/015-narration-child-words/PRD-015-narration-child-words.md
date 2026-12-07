---
title: "PRD-015: Narration Mode 1 — Pre-Literate Child Word Courses"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-07"
status: "Deferred"
priority: "5 — stub; needs the CHILD course type from PRD-014"
---

## Problem

Children who cannot read yet cannot use a text-based course. They need to learn the spoken words for everyday objects, shapes and numbers from a screen that shows no text at all. This is a new kind of course, not an adaptation of the adult ones.

## Scope

**In scope:**
- The `CHILD` course type (declared in PRD-014) and the slide formats it allows.
- Slides that show a picture or shape, speak its word, and ask the child to tap the matching picture.
- Pictures and shapes drawn in code on a canvas, in the manner of PRD-013 stages, with no image files.
- Large tap targets and no reading requirement anywhere, including navigation (Continue is an icon).
- Narration through the PRD-014 narrator.

**Out of scope:**
- Any text on the display. Courses that teach children to read show text and are the `READING` type (PRD-020).
- Speech recognition.
- Parental controls, accounts, or progress reports.
- Adapting any existing adult course.
- Pre-literate deaf children. A `CHILD` course relies on spoken words, so it does not serve them (a known gap, PRD-014); a course for them would be a different course built with specialists.

## Design

To be written. Starting points: a `say` string and a drawn scene per slide; exercise types reduced to tap-the-match and count-the-things; the narrator repeats the prompt on request.

## Success Criteria

To be written once the design is agreed. At minimum: a complete lesson can be finished by a child who cannot read, and no slide displays text.

## Testing

Unit tests for the CHILD slide formats and the drawing code against a fake context; a manual check of tap-target size on a phone.

## Open questions

1. Which object, shape and number vocabularies does the first course teach, and in which language?
2. How are the drawn objects authored without becoming a large body of bespoke code? A shared library of simple shapes is the likely answer.
3. Which existing exercise types, if any, are usable as they are?
4. How is the child kept from leaving the lesson by accident?
