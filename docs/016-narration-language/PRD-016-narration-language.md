---
title: "PRD-016: Narration Mode 2 — Second-Language Learners"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-07"
status: "Deferred"
priority: "5 — stub; needs the LANGUAGE course type from PRD-014"
---

## Problem

Students learning a second language need to hear words and sentences in the target language, with some text to connect sound to spelling. Like mode 1 this is a new course type, not an adaptation of the adult courses.

## Scope

**In scope:**
- The `LANGUAGE` course type (declared in PRD-014) and the slide formats it allows.
- Slides that pair a spoken target-language word or phrase with a picture and some text, with the language tagged per segment so the right voice is chosen.
- Reading and writing exercises built on the same material.
- Read-along (PRD-014) at word level, and at syllable level where the first target language supports it.
- Narration through the PRD-014 narrator.

**Out of scope:**
- The access variants of language courses: `VISUAL` skips listening and speaking and keeps reading and writing (PRD-019); `AUDIO` converts reading and writing (PRD-017).
- Speech recognition and pronunciation scoring.
- Adapting any existing adult course.

## Design

To be written. Starting points: a language tag on every segment; text shown larger and optionally hidden until requested; the narrator replays on request.

## Success Criteria

To be written once the design is agreed. At minimum: a learner can complete a lesson hearing each target-language item spoken, and a voice for the target language is selected or the lack of one is reported.

## Testing

Unit tests for the LANGUAGE slide formats and per-segment language selection against a fake backend; a manual check that voices exist on each platform for the first target language.

## Open questions

1. Which source and target languages does the first course cover? On-device voices differ greatly by language.
2. Resolved: each module has a required `skill` field (`listening | speaking | reading | writing`), checked at load time. LANGUAGE courses are new, so nothing is retrofitted.
3. How are exercises evaluated when the answer is a spoken or written word in another script?
