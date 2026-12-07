---
title: "PRD-019: Access Mode 5 — Visual-Only Instruction for Deaf Learners"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-07"
status: "Deferred"
priority: "4 — stub; depends on PRD-014"
---

## Problem

A deaf learner needs a course in which nothing depends on sound. Most adult courses already work, since they are text, but narration controls are meaningless, and language courses contain listening and speaking modules that cannot be taken. Reading text in a spoken language can itself be hard for learners whose first language is a sign language.

## Scope

**In scope:**
- The `VISUAL` value of the `access` enumeration (PRD-014).
- Hiding narration controls and never signalling anything by sound alone.
- In `LANGUAGE` courses, skipping the listening and speaking modules and keeping reading and writing, with scoring and progress that do not count skipped modules against the learner.
- A check that every course type has no audio-only content or feedback.

**Out of scope:**
- Sign-language video or avatars (binary assets, and out of scope under the code-only rule).
- Speech recognition.
- Rewriting existing courses.

## Design

To be written. Starting points: a flag on language modules naming the skill they exercise, which `access` reads to skip or keep them; simpler, shorter text options for lessons where reading level matters.

## Success Criteria

To be written once the design is agreed. At minimum: a `LANGUAGE` course can be completed in `VISUAL` access with no listening or speaking module shown and no progress penalty.

## Testing

Unit tests for skipping modules by skill and for the scoring rules; a check that no slide or feedback relies on sound alone.

## Open questions

1. Resolved: language modules carry a required `skill` field (PRD-016); nothing existing needs tagging.
2. Resolved: modules skipped for a learner are excluded from lesson, unit and mastery totals, so 100% stays reachable.
3. Should reading-level support for sign-language-first learners be in scope, and how would it be authored?
4. Can a deaf learner be involved in testing before release?
