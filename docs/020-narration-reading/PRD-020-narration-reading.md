---
title: "PRD-020: Narration Mode 6 — Reading Courses for Children"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-07"
status: "Deferred"
priority: "5 — needs the READING course type, the narrator and read-along from PRD-014 and PRD-018"
---

## Problem

Some children's courses exist to teach reading. Unlike the pre-literate courses of PRD-015, they must show text, and the learner needs to see each word as it is spoken. This is a new course type, not an adaptation of `CHILD` or of the adult courses.

## Scope

**In scope:**
- The `READING` course type (PRD-014) and its display rules: large text with generous spacing, and read-along on by default at word level.
- Info slides that show the text and speak it with read-along, optionally with an `svg=` picture.
- Exercises limited to `mc` (including `svg=` picture options, to match a word to its picture), `bool` (read a statement and answer true or false) and `gap` (fill a missing letter or word); other types fail at load time with an error naming the course, module and slide.
- Tapping a word to hear it again.
- Syllable-level read-along as an option a course may enable after its timings are spot-checked; word level is the default.
- Large tap targets and navigation that does not depend on reading.
- Audio as needed under ADR-032: `READING` is needed at `STANDARD` and `AUDIO` access, never at `VISUAL` or `TACTILE`.

**Out of scope:**
- Speech recognition, so the child does not read aloud to the app.
- Accounts, parental controls and progress reports.
- Adapting any adult course.
- Deafblind children who do not read braille, a known gap (PRD-014). A deaf child who reads can take a `READING` course with audio off, where read-along does not apply.
- The reading approach and language of the first course, which are chosen when it is written.

## Design

1. **Display.** Text is large, with wide spacing, and every word is a tap target. Read-along defaults to `WORD` and the learner can change it in settings; a course may override it, but not `access`.
2. **Narration.** Info slides speak when they appear, as in PRD-018. Exercise stems are spoken, then options for `mc` and `bool`.
3. **Word tap.** Tapping a word plays that word's clip from the voice pack, or on-device speech if the pack is absent.
4. **Syllables.** `SYLLABLE` is available for a course only when it declares it. English spoken and written syllables differ, so the course author checks the timings before enabling it; nothing depends on it.
5. **Pictures.** Pictures are `svg=` files, as in PRD-015.
6. **Load checks.** Allowed types are `info`, `mc`, `bool` and `gap`.

## Success Criteria

- A child can finish a lesson by listening and following the marked text, and read-along is at word level by default without any setting.
- Tapping a word speaks it.
- A `READING` course with a disallowed exercise type fails to load with a located error.
- `SYLLABLE` is never offered in a course that has not enabled it.

## Testing

- Unit tests for the `READING` load checks and the read-along level defaults and overrides.
- Component tests for large text, word tap, and the read-along mark at word and syllable level against a fake backend.
- A manual check of text size, spacing and tap targets on a phone in both orientations.

## Resolved questions

1. The first course's reading approach and language are left unspecified.
2. Allowed exercise types are `mc`, `bool` and `gap`.
3. Word level is the default; syllable level is per-course after a timing check.
4. Deaf children who read can take a `READING` course with audio off; non-braille deafblind children are a known gap.
