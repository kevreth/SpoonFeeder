---
title: "ADR-027: Spaced review — fixed ladder, correctness-only scheduling, txt keying"
status: "Accepted"
date: "2026-11-30"
relates_to: "PRD-007-spaced-review.md"
---

## Context

PRD-007 adds per-exercise scheduling to the review system (ADR-018). Four design questions had real alternatives: which scheduling algorithm, what signal drives it, how an exercise is identified, and when a missed item comes back. Constraints: zero backend (ADR-004), no course YAML changes or cross-referencing (ADR-026), `SaveData` keyed by slide `txt` and first-write-wins, all time from the injected `Clock` (ADR-011), storage schemas via Zod (ADR-003).

## Alternatives Considered

**Algorithm**
- *SM-2 / FSRS*: better long-run fit, but needs per-item ease/difficulty state, parameter fitting, and real usage data the project does not have. Hard to explain and to test.
- *Fixed interval ladder (chosen)*: six boxes, constant table (1/3/7/14/30/60 days). Trivial to test, easy to replace later because intervals live in one module.

**Signal**
- *Learner self-rating of recall*: richer, but adds friction and subjectivity; exercises are already auto-graded.
- *Correctness only (chosen)*: uses the signal the app already has.

**Key**
- *Generated IDs in course YAML*: stable across edits, but violates ADR-026 and changes content files.
- *Content hash*: orphaned by any edit, same weakness as `txt` with extra machinery.
- *Slide `txt` (chosen)*: already the `SaveData` identifier. Vocab terms use a `vocab:<term>` namespace because main-course vocab saves are keyed by definition and review synthesises per-term `mc` items.

**Missed item**
- *Due the same day*: a miss could return in the next Due review minutes later and loop.
- *Due the start of the next local day (chosen)*.

## Decision

Use a fixed interval ladder driven by correctness only. Key entries by `txt` (`vocab:<term>` for vocab terms). A correct answer advances one box; an incorrect one resets to box 0, due the start of the next local day. Duplicate `txt` values share one entry and are reported once through telemetry. Orphans are pruned on course load, only after a complete, non-empty load.

## Rationale

Simplicity and testability now, with a clean seam for FSRS later. Reusing `txt` keeps course content untouched. Resetting to box 0 follows the retest-to-criterion rationale in CTX-002.

## Consequences

- Editing an exercise's `txt` restarts that item at box 0.
- Courses with duplicate `txt` (for example `bash` concept checks) schedule those items as one; telemetry makes this visible to authors.
- Local-day arithmetic needs its own helper with an injectable timezone offset, because `Clock` only exposes `now()`.
- Tuning or replacing the ladder touches one module.
