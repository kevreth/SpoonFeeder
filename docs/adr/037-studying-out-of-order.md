---
title: "ADR-037: finished slides, not position, decide what is unlocked, complete or restarted"
status: "Accepted"
date: "2026-12-14"
relates_to: "PRD-026-unit-selection.md"
---

## Context

Several features read "how far the learner is" as "what the learner has done".
Review unlocks scopes up to the highest index reached, prompts fire on passing
an index, and Restart (ADR-030) removes a section and everything after it,
because the course could only resume after the last record.

## Alternatives Considered

**Leave them and only add the jump.** Jumping to the last unit would unlock
review of everything unseen, and Restart would remove units studied earlier in
time but later in the course.

**Keep a progress record for each unit.** Explicit, but a second source of truth
that can disagree with the answers.

**Derive each rule from the finished slides.** No new data beyond the position.

## Decision

A scope is finished when all its slides have a continued record. Unlocking and
prompts use that. The highest-reached mark is kept for what learners have
already unlocked, and advances only through an unbroken run from the start.
Restart removes only its section. This replaces ADR-030's choice for Restart.

## Rationale

The answers already say what was studied, and ADR-036 removes the reason Restart
had to remove later sections.

## Consequences

- Scores, mastery and review records are unchanged.
- Restart keeps later work.
- Review records stay keyed by a unit's place in the course, so inserting a unit
  into a released course would shift them.
