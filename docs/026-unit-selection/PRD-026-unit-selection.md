---
title: "PRD-026: Unit Selection — Study Units in Any Order Without Risking Saved Progress"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-14"
status: "Complete"
priority: "1 (PRD-027 depends on it)"
---

# PRD-026: Unit Selection

## Problem

A course can only be taken from the start. A learner who needs one unit, such as
hazardous materials in a CDL course, has to work through everything before it.

The obstacle is how progress is saved. Each course has one list in
`localStorage`, `[{txt, result, ts, cont}]`, in an envelope with `version: 1`.
There is no stored position: **the last record in the list is the position**.
Records are keyed by slide text, and the first answer wins.

Jumping breaks that rule. After studying a later unit and then returning to an
earlier one, answering a slide that already has a record writes nothing, so the
last record does not move and the app goes back to where that record is.

The same fault exists today without jumping. A slide whose text repeats an
earlier one traps the learner: with slides `a, same, b, same, c`, the walk
visits `a, same, b, same, same, same`. `aws` and `aws-review` contain repeated
slide text.

## Scope

**In:**

- A way to choose any unit of the current course, in every course.
- A stored position, separate from the saved answers (ADR-036).
- The rules that assume study is in order: Continue, course end, review
  unlocking, lesson and unit review prompts, and Restart (ADR-037).

**Out:**

- Choosing lessons or modules.
- Prerequisites or locked units.
- Any change to the format, keys or order of saved answers.
- Turning the course selector back on.
- Keeping two open tabs in step.

## Save data rules

These come before every feature requirement.

1. The list under the course name keeps its key, fields, envelope and
   `version: 1`. A version or schema mismatch makes the storage adapter **delete
   the key**, so an older cached build reading a newer format would erase the
   learner's progress.
2. Loading a course with existing progress must not rewrite that list.
3. The position is a new key, `position_<course>`. Losing or damaging it may
   only return the learner to the position the old rule gives.
4. An older build must still read the data and resume.
5. Fixtures of real save data are captured with the current build **before** any
   code changes, and every later build must load them.

## Behaviour

**Choosing a unit.** A "Units" menu item lists the course's units with how much
of each is finished. A slide is finished when it has a record with `cont` true.

| Unit | Choosing it |
|---|---|
| Not started | Goes to its title slide |
| Partly finished | Goes to its first unfinished slide |
| Finished | Offers Restart, with a confirmation; nothing is removed without it |

**Continue** goes to the next unfinished slide after this one, in course order.
If there is none but an earlier unit is unfinished, the unit list opens. The end
screen appears only when nothing is unfinished.

**Position** is stored whenever a slide is shown, a record is written or a unit
is chosen. It holds the slide's text and index, and enough about the answer list
(length and last key) to tell that something else has changed it since, and
whether Continue was used on the slide. It is
used only if it is still current; otherwise the app uses the last record, as
today. If the last record's text is no longer in the course, the latest record
that is gets used.

**Review.** A lesson or unit unlocks for review when all its slides are
finished, or when the stored highest-reached mark already covers it. The mark
advances only through an unbroken run of finished slides from the start, so
jumping ahead does not unlock unseen material. A review prompt appears when a
lesson or unit becomes finished, not when an index is passed.

**Restart** removes only the chosen section and moves the position to its start.
Today it also removes every later section, which would now destroy units studied
out of order.

**After a jump**, the title trail, info stage, narration and navigation bar show
what they would show on reaching that slide in order.

## Changes a learner could notice

- Restart no longer removes later sections.
- A learner who deleted a middle section and reached the end now sees the unit
  list instead of the end screen.
- A slide whose text repeats a finished one is skipped.

## Success Criteria

1. Any unit can be chosen, and its progress survives a reload and switching
   units.
2. Each fixture from the current build resumes on the same slide as before, with
   the answer list byte-identical after loading.
3. The current build resumes from data written by the new one.
4. A missing, malformed or out-of-date position falls back to the old rule.
5. A course with repeated slide text can be finished.
6. Jumping to the last unit unlocks nothing in review for earlier units.
7. No path removes an answer without the learner confirming it.
8. `make` passes and the replay snapshot shows no change to existing keys.

## Testing

- Unit: the position rules, with in-order, out-of-order, repeated-text, deleted,
  stale-position and changed-course data.
- Unit: review unlocking and restart.
- Fixtures: saved data from the current build, loaded by the new one.
- E2E: choose a unit, answer, reload, switch, finish a course out of order.
- Differential replay (`yarn test:e2e:snapshot`) against the baseline.

## Found while implementing

- Slides without text are never recorded, so Continue could not pass them. Ten
  listed courses that are empty placeholders have such slides. The stored
  position now records that a slide was continued past.
- A build from before this epic reads new data without changing it. It takes a
  course whose last slide is answered as finished, even with earlier units open.
