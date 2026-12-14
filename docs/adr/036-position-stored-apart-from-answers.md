---
title: "ADR-036: the learner's position is stored apart from the saved answers"
status: "Accepted"
date: "2026-12-14"
relates_to: "PRD-026-unit-selection.md"
---

## Context

Position is implied by the last record of the answer list. Choosing units needs
a position that can point anywhere. Learners already have data in that list, and
the storage adapter deletes a key whose version it cannot migrate or whose data
fails its schema.

## Alternatives Considered

**Move the current slide's record to the end of the list.** No new key and no
format change. But it rewrites saved data on every revisit, and a unit chosen
but not yet answered has no record to move.

**Version 2 of the answer list, with a position field.** One key holds
everything. But an older build would meet a version it cannot migrate and delete
the learner's progress, and every reader of the list changes.

**A separate key.** The list is untouched and older builds ignore the key. Two
keys can disagree.

## Decision

Store `position_<course>` with its own version. It records the slide's text and
index, the answer list's length and last key when written, and whether the
slide was continued past (needed for slides with no text, which have no answer). It is used only
while those still match; otherwise the old rule applies.

## Rationale

The answers cannot be damaged by this feature, and the worst outcome of a lost
or wrong position is today's behaviour.

## Consequences

- No migration.
- Anything that changes the answer list must rewrite the position or accept the
  fallback.
- Index plus text separates repeated slide texts, which text alone cannot.
- Slide text stays the key of an answer: repeats still share one record.
