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

The behaviour is defined in PRD-014 (Spoken text, Settings and Read-along). In this mode:

- **Info slides:** with audio on, narration starts by itself when the slide appears and stops when the learner continues.
- **Exercises:** the stem is read, then the options for types that have them.
- **After an answer:** a wrong answer reads `exp` automatically, and the learner can stop it; a correct answer is silent. `AUDIO` learners also hear the verdict and a prompt.
- **Code, math and tables:** announced as "code" or "formula" and skipped, unless an inline marker supplies a spoken form.
- **Settings:** the learner controls the voice and the speed, and `access` is never overridden by the course.
- **Voice:** the generated voice pack (ADR-032), with on-device speech as the fallback.
- **Read-along:** word level where timings exist, sentence level otherwise; code, math and tables exempt.
- **Stage:** independent of the info stage; speech never waits for the scene.

## Success Criteria

With narration on, each info slide is read once when it appears and stops when the learner continues; exercise stems and options are read; a wrong answer reads its explanation and the learner can stop it; no course file needs to change.

## Testing

Unit tests for segment extraction from real slide text (including math, code, lists and AsciiDoc markup) and for the narrator against a fake backend; component tests for the control and the highlight; a manual check on the three platforms.

## Resolved questions

1. Narration starts by itself on each info slide when audio is on.
2. Questions are read with their options automatically.
3. Code and math are announced as "code" or "formula" without an override, with inline markers for spoken forms.
4. The learner controls voice and speed.
5. A wrong answer reads the explanation automatically, stoppable; a correct answer is silent.

The task list for this epic is still to be written.
