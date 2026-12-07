---
title: "PRD-019: Access Mode 5 — Visual-Only Instruction for Deaf Learners"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-07"
status: "Deferred"
priority: "4 — depends on PRD-014 and PRD-016"
---

## Problem

A deaf learner needs a course in which nothing depends on sound. Most adult courses already work, since they are text, but narration controls are meaningless, and `LANGUAGE` courses contain listening and speaking modules that cannot be taken.

## Scope

**In scope:**
- The `VISUAL` value of the `access` enumeration (PRD-014), a learner setting that no course can override.
- Hiding narration controls and never signalling anything by sound alone, including feedback and confirmations.
- In `LANGUAGE` courses, skipping listening and speaking modules and keeping reading and writing, with progress totals that exclude skipped modules (PRD-016).
- A check that no course type relies on audio alone for content or feedback.
- Never offering or downloading a voice pack to a `VISUAL` learner (ADR-032).

**Out of scope:**
- **Sign-language support.** Reading-level help for learners whose first language is a sign language, and sign-language video, avatars or animation, are a known gap (PRD-014). Meaningful support needs authors fluent in the relevant sign language and a plain-language standard, and signing avatars have had mixed acceptance among signers.
- Pre-literate deaf children, a known gap (PRD-015).
- Rewriting existing courses.

## Design

1. **Setting.** `access: VISUAL` is chosen by the learner. The course cannot override it.
2. **Audio.** No audio is played or downloaded. Sound cues (correct, wrong, prompts) always have a visible equivalent.
3. **Language courses.** Modules whose `skill` is `listening` or `speaking` are skipped. The rest are shown normally.
4. **Progress.** Skipped modules are excluded from lesson, unit and mastery totals.
5. **Check.** A test scans exercise feedback and controls for sound-only signals.

## Success Criteria

- A `LANGUAGE` course can be completed in `VISUAL` access with no listening or speaking module shown and no progress penalty.
- No voice pack is offered or downloaded for a `VISUAL` learner.
- No slide, control or feedback depends on sound alone.
- No claim of full accessibility for deaf learners is made beyond this scope.

## Testing

- Unit tests for skipping modules by skill, progress totals, and that `access` cannot be overridden by a course.
- A check that feedback and controls have visible equivalents to any sound.
- User testing with a deaf learner is best effort and is not a release gate; claims are worded as "built to the standard, not user-tested" until it happens.

## Resolved questions

1. Language modules carry a required `skill` field (PRD-016).
2. Skipped modules are excluded from progress totals.
3. Sign-language reading-level support is out of scope, a known gap.
4. User testing is best effort, with no gate.
