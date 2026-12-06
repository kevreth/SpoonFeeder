---
title: "PRD-012: Title Slide Trail — Course, Unit and Lesson Location on Division Title Slides"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-05"
status: "Complete"
priority: "3 — small, independent; delivers part of CTX-002's orientation principle"
---

## Problem

When a learner reaches a unit, lesson or module title slide, it says only where it starts: "Lesson 2:<br>Graphing". It does not say which course and unit that lesson belongs to. In a long course the learner loses their place, and CTX-002 states that "every course, unit, and lesson should open with an overview of the structure ahead", grounded in advance-organizer theory (Ausubel). A location trail is the smallest part of that: it tells the learner where they are in the structure before the content starts. GitHub issue #48 asks for exactly this.

## Scope

**In scope:**
- Showing a trail of the enclosing course, unit and lesson, with their automatic numbers, on unit, lesson and module title slides.
- Generating the trail automatically from the course structure. Authors write nothing new.
- The course title slide is unchanged, as the issue specifies.
- Translating the trail labels (`CRS`, `UNT`, `LSN`) through the translation system (en-US and zh-CN), with accessible expansions so screen readers say "Course", "Unit" and "Lesson" instead of spelling out the abbreviations.

**Out of scope:**
- Any overview of the structure *ahead* (a knowledge graph or outline). That is a separate and larger piece of the orientation principle.
- A persistent header or breadcrumb on exercise slides. This epic covers title slides only.
- Changes to course YAML, or to how authors name divisions.
- Translating the existing headings ("Unit 3:", "Lesson 4:", "Module 3"). Their text is the slide's `txt`, which is the save key, so a locale-dependent heading would give each language its own save records and switching language would orphan a learner's title-slide progress. Only the display-only trail can be translated.

## Design

### What the learner sees

For example, a module title slide in a course "Algebra I", unit 3 "Quadratics", lesson 4 "Graphing":

```
CRS:     Algebra I
UNT 3:   Quadratics
LSN 4:   Graphing

           Module 3
            Roots
```

A lesson title slide shows the course and unit lines above its own heading. A unit title slide shows the course line above its own heading. The numbers are the existing automatic counters, and the title text itself stays as it is today.

### The title slide's `txt` must not change

Title slides are info slides, and info slides record a save keyed by their `txt` when the learner passes them (`handleAnswer` in `IndexPage.vue` calls `slide.saveData()`, and `SaveData` finds records by `txt`). If the trail were added to `txt`, every existing learner's saved title-slide records would stop matching, so their progress would silently regress. It would also change what the review and progress code see.

So the trail is carried separately: the generated title slide gets a new, in-memory, display-only field holding the trail entries, and `InfoExercise.vue` renders it above the heading when present. `txt` is byte-identical to today's value, so no stored data changes. The field is produced by `JsonProcessor`, never read from course YAML, so ADR-026 (no cross-referencing in course content) is unaffected.

### Architecture

- `JsonProcessor` (`course/courseData/jsonProcessor.ts`) builds the title slides in its `course_start`, `unit_start`, `lesson_start` and `module_start` callbacks. Its parent parameter is typed `void`, so the callbacks do not receive the enclosing division. The processor therefore records the current course name, unit and lesson (name and counter) on itself as each starts, and resets that state when a course starts so a reused instance cannot leak a previous course's names.
- The number of slides is unchanged, so the review boundary map and scope detection, which depend on slide positions, are unaffected.
- `InfoExercise.vue` renders the trail, with long names wrapping and in both light and dark themes.

### Decisions

Resolved with the owner on 2026-12-05 and logged in `DEC-012.jsonl`.

1. **Wording.** Use the abbreviations from the issue (`CRS`, `UNT`, `LSN`). Because screen readers would otherwise read them as letters, each carries an accessible expansion.
2. **Translation.** Add translation keys now, for the trail labels only. The headings stay as they are, for the reason given under Scope.
3. **Duplicate titles.** Two slides with the same title share one save record. This is deliberate: the title is the key so that course authors never have to add keys to slides. It is not a limitation to fix. Authors who want separate records give the slides distinct titles.

## Success Criteria

- Unit, lesson and module title slides show the trail of their enclosing divisions with correct automatic numbers; the course title slide is unchanged.
- Every title slide's `txt` is identical to its value before this change, and saved records recorded before the change still match.
- The number and order of slides in every course is unchanged, so review boundaries, progress and the existing end-to-end flows behave as before.
- The trail never shows a previous course's names after switching courses.
- The trail labels are translated in en-US and zh-CN, and screen readers announce the full words.
- The differential replay snapshot shows no deviation.
- `make` passes.

## Testing

- `JsonProcessor`: the trail for each division level, counters, nested resets between units and lessons, and no state carried across two consecutive courses.
- That title-slide `txt` values are unchanged for a representative course.
- `InfoExercise` rendering with and without a trail, with long names, in both themes, in both locales, and with accessible expansions present.
- That slide counts and positions, and therefore the review boundary map, are unchanged for the shipped courses.
- End-to-end coverage that unit, lesson and module title slides display the trail, with selectors kept in lockstep (ADR-022).
- Differential replay snapshot comparison (ADR-015), which is the check that no saved title-slide record was orphaned.
