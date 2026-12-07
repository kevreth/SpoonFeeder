---
title: "CTX-005: Stage Suitability by Course"
updated: "2026-12-07"
relevant_to: "PRD-013"
---

## Purpose

PRD-013 adds an optional animated stage to consecutive info slides. A stage only earns its place when it passes the four tests in CTX-002 (removal, meaning, continuity, content dependence), so most courses will not use one. This table records a first pass over every course, so the decision to build more than the `history` stages is made with the whole picture.

## Method and limits

The rating is a desk review: the number and shape of info slides in each `course.yml` (counted from the `inst` lists), and a read of a sample of their text. It is a judgement against the four tests, not a measurement. It does not see motion, and a rating is a prediction until a prototype is built and the owner has approved it. Only the Big History timeline has that approval. Courses were counted from `inst` entries only, so info slides stored elsewhere would not appear.

The most important measure is the **longest run of consecutive info slides**, because a stage persists across a run; a course whose info slides are separated by questions has little to animate between.

## Ratings

| Course | Info slides | Longest run | Rating | Why |
|---|---|---|---|---|
| history | 13 | 4 | **Approved** | Time is an axis; the timeline prototype is the accepted design. |
| docker | 37 | 6 | **Good** | Images, layers, containers and registries are structures that can be built and moved. Prototype exists; not yet reviewed by the owner. |
| bash | 138 | 10 | **Good** | A command line changes as it is typed, and prefixes, pipes and paths have visible structure. Prototype exists; not yet reviewed by the owner. The 138 slides make it the largest candidate. |
| javascript | 15 | 6 | **Good** | Execution, scope and prototype chains are processes. Prototype exists; not yet reviewed by the owner. |
| word.problems | 65 | 16 | **Possible, high value** | Longest runs of any course: worked examples build a diagram and a table across consecutive slides. The artifact is already built incrementally in view, so a persistent scene could do it continuously. Slides are fragments of math, which makes layout and the content rule harder. No prototype. |
| spring | 6 | 6 | **Possible** | One run of six slides describing layers and how they call each other, a natural layered diagram. Too few slides to justify a stage on its own. |
| vue | 7 | 5 | **Low** | The info slides repeat one sentence with a different clause highlighted. That is text emphasis, not a picture, and a stage would add nothing the highlight does not. The course's real structure (component, reactivity) has few info slides. |
| nclex-rn | 1,192 | 2 | **Poor** | Isolated clinical facts, never more than two in a row. There is no scene for slides to move through, and animating them would be the decoration CTX-002 rejects. |
| aws | 23 | not computed | **Possible** | Client-server and managed-services material has simple structure (servers, requests, scaling) but few slides, and I have not read it closely. |
| algebra1 | 8 | 1 | **Not yet** | The info slides are placeholders. |
| test | 3 | 3 | **Not applicable** | The development course. |
| aws-review, kafka, kubernetes, express, node, react, quasar, typescript, kotlin, csharp | 0 | 0 | **None** | No info slides. |
| android, asp.net-core, template | 0 | 0 | **None** | A skeleton, an index page, or the template. |

## What this means

- **Likely good fits:** `history`, `docker`, `bash` and `javascript`, which are the four prototyped subjects, plus `word.problems` as the highest-value unprototyped candidate. That is roughly one in five courses, fewer than the quarter to a third I estimated earlier, because many courses have no info slides at all.
- **Where a stage would be decoration:** `nclex-rn` (the largest course) and `vue`.
- **Order of work:** `history` first, as planned. After that the choice is between `bash`, which has the most slides, and `word.problems`, which has the longest runs but the hardest content. Neither should be built before the owner has reviewed the existing prototypes (TSK-013 T-935).
- **Not a commitment.** A stage is optional per course, so ratings can change as authors write courses with more consecutive info slides.
