---
title: "ADR-035: state differences are modeled as facts, separate from wording"
status: "Accepted"
date: "2026-12-14"
relates_to: "PRD-025-cdl-courses.md"
---

## Context

CDL courses share most of what they teach and differ by state. The courses must be written in our own words from facts, with the source of each fact known. ADR-026 rules out IDs and references in course content, because keeping them in step by hand had caused defects.

## Alternatives Considered

**Text overlays only.** No IDs. A different number means replacing whole slides, nothing says what actually differs between states, and no fact has a recorded source.

**A fact model: facts have IDs, states give values, questions take values from facts.** Differences are data that can be compared and checked. It introduces IDs and references into authored files.

**Fifty-two courses with sources noted in comments.** Nothing to build, and nothing can be checked.

## Decision

Facts are modeled separately from wording. Fact IDs and references exist only in the CDL source files. The composed `course.yml` has none.

This is a limited exception to ADR-026. That decision stands for course content.

## Rationale

The problem that led to ADR-026 was references that drift unnoticed. Here a script resolves every reference before anything is committed, and fails on one that is missing, unverified or contradictory. Without IDs, there is no way to say that two states' differing values answer the same question.

## Consequences

- Each new state is mostly a matter of checking facts, not rewriting questions.
- A manual revision shows which facts, and so which questions, to recheck.
- Authors maintain fact IDs. A renamed ID fails composition until every use is updated.
- Questions must be written so that they stay correct for any value, which constrains wording.
- A state that differs in a way values cannot express still needs an overlay.
