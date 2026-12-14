---
title: "PRD-027: The Rest of the Washington CDL Course"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-14"
status: "Active"
priority: "2 (after PRD-026)"
---

# PRD-027: The Rest of the Washington CDL Course

## Problem

`cdl.wa` covers air brakes and a few licensing rules. The rest of the knowledge
tests and the whole skills test are missing.

## Scope

**In:** `cdl.wa`, built in stages on the shared material of PRD-025.

| Stage | Content | Manual sections, for facts |
|---|---|---|
| 1 | General knowledge: inspection, control, hazards, conditions, emergencies, fitness, cargo, licensing rules | 1–3 |
| 2 | Combination vehicles | 6 |
| 3 | Passengers and school buses | 4, 10 |
| 4 | Doubles, triples and tank vehicles | 7, 8 |
| 5 | Hazardous materials | 9 |
| 6 | Skills test: vehicle inspection, basic control, road driving | 11–13 |

Air brakes (section 5) is done.

**Out:** other states, a California course, timed practice exams, and claims to
reproduce real test questions.

## Requirements

The source rules of PRD-025 apply: the manual supplies facts only; wording,
organisation and drawings are our own.

- **Sources split by unit.** One `common.yml` will not stay manageable. Shared
  material becomes one file per unit, and likewise for facts.
- **Provenance per slide.** A source-only `src` field names the manual section
  or regulation behind a slide that uses no fact. Composition removes it.
- **Similarity report.** The eight-word copy check passed text that followed the
  manual closely. `make cdl-similar` lists, for each of our sentences, the
  closest manual sentence by shared words, most alike first. Each stage is read
  against that list before merging.
- **Facts only where states can differ.** Advice on safe driving that every
  state teaches is shared text with a `src`, not a fact.
- **No repeated slide text or division names**, checked on the composed course,
  since text is the key of an answer.
- **Skills test as preparation.** Order inspections and manoeuvres with `sort`,
  name parts with `label` on our own drawings, and say in the course that it does
  not replace practice in a vehicle.
- **Unit order.** Order freely until the course is released to learners; after
  that, add units only at the end (ADR-037).

Expect a few hundred questions.

## Open decision

The menu's course selector is commented out in `DropList.vue`, so a learner
cannot choose `cdl.wa`. Before release, decide between turning it on and shipping
a build with `DEFAULT_COURSE=cdl.wa`.

## Success Criteria

1. Every stage's content composes, validates and can be completed in the browser.
2. Every slide has a `src` or uses a fact with a source.
3. The copy check finds nothing, and the similarity list has been read.
4. No two slides or divisions of the composed course share a name or text.
5. A learner can choose any unit (PRD-026).
6. `make` passes.

## Testing

- Unit: composition from several files, `src` removal, the repeat check and the
  similarity report, with invented content.
- E2E: the composed course, unit by unit.

## Teaching standard

Every stage meets PRD-029; `cdlPedagogy.test.ts` checks it for composed courses.
