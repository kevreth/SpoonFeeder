---
title: "PRD-020: Narration Mode 6 — Reading Courses for Children"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-07"
status: "Deferred"
priority: "5 — stub; needs the READING course type from PRD-014"
---

## Problem

Some children's courses exist to teach reading. Unlike the pre-literate courses of PRD-015, they must show text, and the learner needs to see each word as it is spoken. This is a new course type, not an adaptation of `CHILD` or of the adult courses.

## Scope

**In scope:**
- The `READING` course type (declared in PRD-014) and the slide formats it allows.
- Slides that show large text and speak it with read-along (PRD-014), defaulting to word level, with syllable level for early decoding where a language supports it.
- Exercises that connect a written word to its sound or its picture, with pictures drawn in code and no image files.
- Large tap targets and no reliance on reading to navigate.
- Audio as needed under ADR-032: `READING` is needed at `STANDARD` and `AUDIO`, never at `VISUAL` or `TACTILE`.

**Out of scope:**
- Speech recognition, so the child does not read aloud to the app.
- Accounts, parental controls and progress reports.
- Adapting any adult course.

## Design

To be written. Starting points: a text size and spacing set for early readers; the child can tap a word to hear it again; syllable marks where read-along is at syllable level.

## Success Criteria

To be written once the design is agreed. At minimum: a child can finish a lesson by listening and following the marked text, and read-along defaults to word level without any setting.

## Testing

Unit tests for the READING slide formats and read-along timing against a fake backend; a manual check of text size and tap targets on a phone.

## Open questions

1. Which reading approach does the first course follow (phonics, sight words, or both), and for which language?
2. Which exercise types are usable as they are, and which need a reading-specific form?
3. A deaf child who reads can take the text with audio off, and read-along then does not apply; deafblind children who do not read braille are a known gap (PRD-014).
4. Is syllable level reliable enough in the first language to enable?
