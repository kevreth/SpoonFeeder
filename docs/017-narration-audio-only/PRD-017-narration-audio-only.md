---
title: "PRD-017: Narration Mode 3 — Audio-Only Instruction for Blind Learners"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-07"
status: "Deferred"
priority: "4 — stub; depends on PRD-014 and must work with every course type"
---

## Problem

A blind learner needs to complete a course without seeing the screen. Screen readers help, but SpoonFeeder's exercise types (sort, gap fill, imap, label) are visual, and slide text includes math, code and tables that do not read well aloud.

## Scope

**In scope:**
- An audio-only delivery mode: no displayed text, large click or tap areas, and every action reachable and announced by sound.
- The `AUDIO` value of the `access` enumeration (PRD-014).
- Support for all three course types (`ADULT`, `CHILD`, `LANGUAGE`).
- An audio-only interaction for every exercise type a course in that mode uses, or a rule that excludes the type.
- Authored spoken text (`say`) for math, code, tables and diagrams.
- A defined boundary between this mode and an assistive screen reader, so the two do not double up.

**Out of scope:**
- Braille output.
- Speech recognition.
- Converting existing courses automatically.

## Design

To be written. Starting points: the screen divided into a few very large regions (repeat, option, continue); a spoken description of the current position and available actions on request; keyboard and switch access alongside the mouse.

## Success Criteria

To be written once the design is agreed. At minimum: one lesson of each course type can be completed with the display covered.

## Testing

Unit tests for the audio-only interaction mapping and the spoken-position logic; a manual run by someone who uses a screen reader, with a screen reader on and off.

## Open questions

1. For language courses, listening and speaking stay and reading and writing are converted to audio-only forms; what does a converted writing exercise look like without a keyboard and screen?
2. Resolved in principle: the mode ships only when every exercise type a course uses has an audio-only form. Designing forms for gap fill, sort, imap and label is therefore part of this epic, and it delays the mode.
3. Should this mode build on the browser's screen reader support, or replace it while active?
4. How are math and code presented aloud, and who authors the spoken forms?
5. Can a blind learner be involved in testing before release?
