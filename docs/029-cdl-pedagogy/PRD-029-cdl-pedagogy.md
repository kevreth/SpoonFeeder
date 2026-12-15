---
title: "PRD-029: CDL Course Pedagogy — Teach Before Asking, Explain After"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-14"
status: "Complete"
priority: "1 (before PRD-027)"
---

# PRD-029: CDL Course Pedagogy

## Problem

`cdl.wa` does not follow CTX-002. None of its multiple-choice answers is taught
before it is asked, no question has an explanation, practice is only
multiple-choice and yes/no, there is no overview, one question depends on the
one before it, and one module teaches nothing.

The app adds two obstacles: yes/no, fill-in and ordering slides drop their
explanations, and fill-in and ordering slides never shuffle.

## Scope

**In:** the shared CDL material and Washington's overlay; those two app faults;
automated checks for composed CDL courses.

**Out:** new topics (PRD-027); turning shuffling on, which stays off while
testing; other courses.

## Success Criteria

- Every multiple-choice, fill-in and ordering answer appears in teaching text
  earlier in its lesson.
- Every module that asks also teaches, every question is explained, and no
  question depends on another.
- The course and each unit open with an overview that is practised.
- Multiple-choice, yes/no, fill-in and ordering are all used.
- With shuffling on, fill-in and ordering slides do not start in answer order.
- No run of eight words is shared with a manual.

## Testing

Unit tests of the course rules, the explanations and the shuffling; a browser
test that completes the course and opens an explanation of each type.
