---
title: "PRD-025: CDL Courses — One per State, Composed from Shared Material"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-14"
status: "Complete"
priority: "3 (new content)"
---

## Problem

We hold the Commercial Driver's License (CDL) manuals for 50 states, DC and Puerto Rico, converted to Markdown, but SpoonFeeder has no CDL course. The intention is one course per state, with common assets shared.

The manuals overlap heavily. In the median manual, 83% of the paragraphs over 200 characters appear verbatim (ignoring case and punctuation) in at least nine other states. Writing 52 independent courses would mean maintaining the same questions up to 52 times. SpoonFeeder has no way to share material between courses: each course is one self-contained `course.yml`.

## Source material

- Converted manuals: `~/library0/temp0/kav/spoonfeeder/cdl/data/<state>.cdl/`, 257 MB with about 4,350 images. `AGENTS.md` there describes the layout.
- Scripts that build it: the `spoonfeeder/cdl` repo. Its `data` symlink points to `~/temp0/...`, which does not exist.
- Images are already deduplicated: file names are unique, and manuals refer to each other's folders.
- Overlap varies from 0% to 98%. DE, NV, PR (0%), LA (1%), CA (18%) and MD (21%) are outliers whose cause has not been examined.
- Some links in `cdl/links.yml` point to a third-party mirror (`driving-tests.org`) rather than the state.

## Scope

In:

- A model of the facts a driver must know, and of how each state's facts differ.
- A way to compose a state's course from shared questions, the state's facts, and the state's own additions, replacements and removals.
- One shared folder for CDL drawings that we make ourselves.
- A validator check for images named by AsciiDoc `image` macros.
- A local check for text copied from the manuals.
- One pilot course, Washington, covering the air brakes section (shared) and one module of Washington licensing rules (state-specific).
- California's facts for the same topics, with no course, to test the fact model against real differences.

Out:

- The other 51 courses, and the rest of the manual. A later epic covers them once the pilot shows the mechanism works.
- Changes to the app's loader, exercise types or saved-data format.
- Automatic generation of facts or questions from the manuals.
- Fixing the `cdl` repo.

Washington is the pilot state (confirmed by the owner). Its overlap (77%) is near the middle and its manual comes from the state's own site.

California is the comparison state because its overlap is low (18%), so it is likely to differ in ways the model has to express.

## Source rules

We have a copyright problem with the manuals, so we follow course-prep practice: facts and rules are free to teach, but the way a publication expresses them is not. This is the project's working rule, not legal advice.

- **Sources are for facts.** Manuals show what a driver must know and where states differ. Where a federal rule covers a fact, check it against 49 CFR (mainly Parts 383, 392 and 393), which is public domain.
- **Write from the fact list.** Record each fact and its source first. Write explanations and questions from the facts, without the manual's sentences in view.
- **Do not mirror the manual.** Organize lessons around what the learner has to be able to do.
- **Draw our own images** from how the thing works, without tracing or closely imitating a manual's figure. No manual image or text enters the repository.
- **Do not imply endorsement.** No state seals or AAMVA branding, no claim of real exam questions, and a notice that the course is not an official publication.
- **Keep provenance.** Each fact records its source and edition, so a manual revision shows what to recheck.

## Fact model

A **fact** is one checkable thing a learner must know, independent of any wording or state:

- an ID,
- a statement in our own words,
- a type: number (with unit), range, yes/no, one choice, a set, or short text,
- the federal value and citation, where a federal rule covers it.

Each state records, for every fact its course uses, one of:

| Status | Meaning | State records |
|---|---|---|
| `same` | Checked, and the state follows the federal value | source |
| `differs` | The state's value is different or stricter, or no federal value exists | value and source |
| `not_applicable` | The rule does not exist in this state | source |
| `unverified` | Not yet checked | nothing |

**Silence never means "same".** Composition fails for a fact that is `unverified` or missing. A state can also define facts of its own, used by its own content.

Comparing states then means comparing values fact by fact. The composer can report that table without reading any course text.

## Design

See [ADR-034](../adr/034-shared-course-material.md) (composing ahead of time) and [ADR-035](../adr/035-course-fact-model.md) (the fact model).

```
src/courses/
  cdl.common/            # no course.yml, so it is not a course
    facts.yml            # fact definitions and federal values
    common.yml           # shared units, lessons, modules and questions
                         # (since PRD-027: units/NN-name.yml, one file per unit; facts likewise in facts/)
    images/              # our own SVG drawings
  cdl.wa/
    facts.yml            # Washington's status, value and source for each fact
    overlay.yml          # content only Washington has, or does differently
    course.yml           # generated; committed; never edited by hand
```

Shared questions take values from facts through placeholders such as `{{brake.max_loss}}`, in the question, options, answer and explanation:

- A question that depends on a `not_applicable` fact is left out.
- Wrong options are written by the author. Composition fails if one equals the state's correct value.
- A yes/no question states a value: the true one, or a wrong one the author supplies. Composition fails if the wrong one equals the true one.

Differences in value need no overlay. An overlay is for differences in substance. It names divisions by their `name` path and shared slides by a short key, and can add, replace or remove them. Only a shared slide that some state replaces or removes needs a key. Editing wording or values therefore does not break an overlay. Composition fails, naming the target, if it refers to something that does not exist.

Placeholders and keys exist only in the source files. The generated `course.yml` has plain text and neither.

## Success Criteria

- `cdl.wa` appears in the course list and can be completed in the app.
- Its `course.yml` is produced entirely from the shared and Washington sources, and a test fails if the committed file differs from a fresh composition.
- Every fact the course uses has a status, and a source unless composition has rejected it.
- Changing a shared question or a Washington value changes the course after recomposing, with no edit to `course.yml`.
- The overlay exercises all three operations.
- Composition fails for a missing or `unverified` fact, a wrong option equal to the correct value, and an overlay target that does not exist.
- The fact table shows where Washington and California differ from the federal values and from each other.
- Every fact the pilot uses has a status and source for California. Each difference is expressible by a value or a status, or is recorded as needing an overlay or a change to the model.
- The repository holds no manual text or image, and the copied-text check reports nothing for `cdl`.
- The validator reports a missing image named by an `image` macro.
- Every existing course still passes validation, and `make` passes.

## Testing

- Unit tests for composition, using invented states and facts: each status, each question rule, each overlay operation, and each way composition can fail.
- A test that committed `course.yml` files match their sources.
- Unit tests for the new validator rule and the copied-text check.
- The existing all-courses validation covers the generated course.
- A manual run through `cdl.wa` in the browser, including a shared drawing.

The copied-text check flags any run of eight or more words that also appears in a manual. The manuals are outside the repository, so it is a local `make` target, not part of the test suite. It finds copying, not close paraphrase, so a person still reads the content.

## Findings from the pilot

What Washington's and California's facts showed about the model:

| Finding | Handling |
|---|---|
| Spring brakes come on across a range of pressures | Added the `range` type |
| Washington warns at 60 psi; the federal equipment minimum is 55 | `differs`, as designed |
| Washington gives one leak limit for any combination; California gives more for three or more vehicles | Washington records its figure under each fact |
| California allows less loss if the towed vehicle has no air brakes | Not expressible as one value. The shared questions say the vehicles have air brakes |
| Washington words a limit "less than", California "not more than" | Questions ask for "the limit", which suits both |
| California's handbook gives two different warning pressures | One value recorded, with the conflict in the entry's `note` |

A California course would need no overlay for the shared air brake questions. Its licensing rules that differ in substance would.

## Authoring limits

- The renderer resolves only the **first** image in a text field from the course folder, and draws it 200 px high. One image per field, no wider than about 3:2.
- The manuals used are converted copies, and the Washington one shows no edition.
