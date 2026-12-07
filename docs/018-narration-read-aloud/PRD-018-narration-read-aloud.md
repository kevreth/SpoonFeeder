---
title: "PRD-018: Narration Mode 4 — Read-Aloud for Adult Courses"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-07"
status: "Active"
priority: "3 — first mode to ship; delivers the shared narrator from PRD-014"
---

## Problem

Adult students in long study sessions often prefer to listen instead of read, or to listen while reading. Adults with limited literacy still need to learn the content and benefit most from hearing and seeing the words together. The existing courses are text only, and rewriting them is not an option. The text that is already there should be read aloud, with no change to the courses.

## Scope

**In scope:**
- Read-aloud of `ADULT` courses: info slides, and the text of questions and options.
- A play, pause and replay control, and an "audio on" preference that is remembered and off by default.
- Using the generated voice pack (ADR-032) when the learner has audio on, downloaded on demand, with on-device speech as the fallback.
- Read-along (PRD-014): marking the text being spoken in the card at sentence level, and at word level where the voice pack has word timings. Adults with limited literacy are an intended audience.
- The shared narrator and on-device speech backend from PRD-014, delivered as part of this epic.
- An optional `say` override on any slide for text that does not read well aloud.

**Out of scope:**
- Auto-advancing. Narration never moves to the next slide, and Continue is never delayed or disabled.
- Hiding the text. This mode adds sound to the display; it does not replace it.
- Audio-only operation (PRD-017).

## Design

To be written. Starting points: segments taken from the rendered card, skipping code blocks and reading math through the `say` override or a short fallback phrase; narration starts when a slide appears if enabled, and cancels when it changes; exercise slides read the question and options on request.

## Success Criteria

To be written once the design is agreed. At minimum: with narration on, each info slide is read once when it appears, stops when the learner continues, and no course file needs to change.

## Testing

Unit tests for segment extraction from real slide text (including math, code, lists and AsciiDoc markup) and for the narrator against a fake backend; component tests for the control and the highlight; a manual check on the three platforms.

## Open questions

1. Should narration start by itself on each info slide when enabled, or only on pressing play?
2. How are questions read: the stem only, the stem and options, or the stem and options on request?
3. How are code blocks and math handled when no `say` is given: skipped, announced as 'code' or 'formula', or spelled out?
4. Which voice, rate and language settings does the learner control?
5. Does a feedback explanation after an answer get read?
