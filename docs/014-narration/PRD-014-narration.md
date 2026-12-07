---
title: "PRD-014: Narration — A Spoken Layer and a Course Type Enumeration"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-07"
status: "Active"
priority: "3 — umbrella for four narration modes; the shared layer ships with the first mode"
---

## Problem

SpoonFeeder is read-only. Every slide is text on a screen, which excludes learners who cannot read yet, who are learning to read a second language, who cannot see the screen, or who simply prefer to listen. Four distinct audiences want a spoken layer, and a fifth (deaf learners) needs the opposite: a course that never depends on sound. They are not the same product:

| Mode | Audience | Needs | Epic |
|---|---|---|---|
| 1 | Pre-literate children | No text at all; teach the words for everyday objects, shapes, numbers | PRD-015 |
| 2 | Second-language students | Like mode 1, with more use of text | PRD-016 |
| 3 | Blind learners | Audio only; no displayed text; large mouse targets | PRD-017 |
| 4 | Adult students who prefer not to read | The existing courses, read aloud | PRD-018 |
| 5 | Deaf learners | No dependence on sound; audio-based content skipped or converted | PRD-019 |
| 6 | Children learning to read | Text shown and spoken together, with read-along | PRD-020 |

Modes 1, 2 and 6 cannot be produced by adding narration to the adult courses. They need new course types with their own content. Mode 3 must work for every course type. Mode 4 is narration added to existing content.

## Scope

**In scope (this epic):**
- A **course type** enumeration, `ADULT | CHILD | LANGUAGE | READING`, declared in `course.yml` and defaulting to `ADULT` so every existing course is unchanged.
- An **access** enumeration, `STANDARD | AUDIO | VISUAL | TACTILE`, a learner setting that is independent of course type (see Design).
- A **narrator**: a framework-agnostic service in `src/ts/main/narration/` that turns a slide into speakable segments, speaks them, and cancels on slide change, behind an interface with a replaceable speech backend.
- **Voice packs**: generated audio delivered separately from course files, one pack per course per voice, chosen by the rule in ADR-032.
- An **on-device speech backend** using the platform text-to-speech (the Web Speech API in the browser and Electron, the system engine under Capacitor), with feature detection and a silent fallback.
- A user preference for narration, persisted locally, with the narrator off by default.
- Coordination rules between narration and the other presentation layers (the info stage of PRD-013, screen readers).
- The four mode epics, each as a stub PRD to be developed in turn.

**Out of scope:**
- Auto-advancing slides. Narration never advances, delays or disables Continue.
- Speech recognition. No mode asks the learner to speak.
- Live cloud text-to-speech at run time.
- Writing the CHILD or LANGUAGE course content.
- A dedicated deafblind mode (see Design: `TACTILE` is a conformance target).

## Design

### Where the voice comes from

Superseded in part by ADR-032: generated audio files are accepted, because plain text always backs them up and they are generated from it. They are delivered as voice packs, separate from course files, by rule from course type, `access` and an audio preference (default off). On-device speech remains the fallback and the first-run path. The sources considered:

- **On-device speech.** No files, works for any text in any course, offline once voices are installed. Voice quality and the set of voices vary by device; the Linux Electron build depends on a system speech service and may expose no voices.
- **Pre-generated AI audio files.** Better and consistent voices, but they are binary assets, large across long courses, and conflict with the code-only rule recorded in PRD-013.
- **Live cloud text-to-speech.** Needs a network and a key, breaks offline use, and sends course text to an outside service.

The narrator is written against an interface so a second backend can be added later as an opt-in per course. The first delivery uses on-device speech only.

### Course types

`course_type` is a top-level `course.yml` field. The type decides which slide formats a course may use and which narration modes it offers.

| Type | Narration modes available |
|---|---|
| `ADULT` | read-aloud (mode 4), read-along, audio-only (mode 3) |
| `CHILD` | the child word mode (mode 1, no text), audio-only (mode 3) |
| `LANGUAGE` | the language mode (mode 2), read-along, audio-only (mode 3) |
| `READING` | the reading mode (mode 6), read-along on by default, audio-only (mode 3) |

The type is validated at load time; an unknown value fails with an error naming the course.

### Read-along

**Read-along** is the user-facing name for marking the text being spoken while the audio plays. The technical description, used in code and docs, is **synchronized highlighting**.

- **Levels** (a learner preference, default off except in `READING` courses where it defaults to word): `OFF`, `SENTENCE`, `WORD`, `SYLLABLE`.
- **Who uses it:** adults at `STANDARD` with audio on, including adults with limited literacy (PRD-018); `LANGUAGE` learners (PRD-016); children in `READING` courses (PRD-020). It does not apply to `CHILD` courses, which show no text, to `AUDIO` learners, who see none, or to `VISUAL` learners, who have no audio.
- **Timings:** word times are produced at build time, from the voice engine where it reports them or by forced alignment of the finished clip against its text, and stored as text in the voice pack manifest (ADR-032): start, end and character range per word. `SYLLABLE` additionally needs phoneme times and a syllable split per language, is approximate for English, and is scoped to `LANGUAGE` and `READING` courses.
- **On-device speech** gives only `SENTENCE` level, because word boundary events are unreliable across engines and voices.
- **Rendering:** the highlighter marks character ranges in the rendered card without restructuring it, so code, math and tables are not broken. The CSS Custom Highlight API is the candidate; support in the Android WebView and Electron is unchecked.
- **Text must match speech:** a `say` override that changes the wording breaks the character mapping; the highlight then falls back to the sentence unless the author marks the correspondence.
- **Accessibility:** the mark must not rely on colour alone and must respect reduced motion.

### Access

`access` is a learner preference, stored locally, not a course property, and it combines with any course type. The values name the channel the learner uses, not the person.

| Value | Channel | Mode |
|---|---|---|
| `STANDARD` | Sight and hearing as the course was written | default; narration optional (PRD-018) |
| `AUDIO` | Sound only; no displayed text | PRD-017 |
| `VISUAL` | Sight only; nothing depends on sound | PRD-019 |
| `TACTILE` | Touch, through a refreshable braille display driven by a screen reader | conformance target, no mode of its own |

`TACTILE` is delivered by semantic text, correct ARIA and complete keyboard operation, which any screen reader and braille display then use. It cannot be tested without a deafblind user or a braille display, so it is stated as a requirement and is not claimed to work until it has been tried.

For language courses the four skills interact with `access`: for `VISUAL` the listening and speaking modules are skipped and reading and writing stay; for `AUDIO` listening and speaking stay and reading and writing are converted to audio-only forms.

### The narrator

A slide becomes a list of **segments**: a piece of text, a language tag, and a role (heading, sentence, option, label). Segments come from the slide's own text, with an optional `say` override where the written form is not speakable (math, code, tables, abbreviations). The narrator speaks one segment at a time, reports which is current so the display can highlight it, and can pause, resume, skip and cancel. Changing slide cancels speech at once.

### Coordination

- The info stage is `aria-hidden` and is unaffected; narration reads the text card, which is already a complete statement of the content.
- Narration is not a screen reader. It must not announce through live regions in a way that doubles with a screen reader; mode 3 defines that boundary.

### Audio delivery

See ADR-032. In short: audio is never in the course files; `CHILD` and `LANGUAGE` builds ship the default voice pack as separate files; `ADULT` builds ship none and download a pack when a learner is `AUDIO` or turns audio on; `VISUAL` and `TACTILE` learners never get audio. Packs are build outputs, not committed. Extra voices are optional downloads, at no cost where an open-source voice with a suitable licence is used.

## Success Criteria

- A course with no `course_type` loads and behaves exactly as before.
- Every stub PRD names its audience, scope and open questions, and a mode can be developed without changing another mode's PRD.
- The narrator can speak, pause, resume and cancel a slide's segments in a supported browser, and degrades to silence, with a visible indication, where no voice exists.
- No audio is committed to the repository or included in any course file; packs are build outputs.
- An adult at `STANDARD` with the audio preference off downloads and bundles no audio.

## Testing

- Unit tests for course-type validation and the default.
- Unit tests for segment extraction and for the narrator's state machine against a fake speech backend, including cancel on slide change and behaviour when the backend is absent.
- Unit tests for the audio-needed rule over every course type, access value and preference value, and for the pack manifest and clip lookup.
- A manual check of the speech backend in Chrome, the Electron build, and the Android WebView.

## Open questions

1. Does the Android WebView at the project's minimum SDK expose the Web Speech API, or is a Capacitor text-to-speech plugin needed? (TSK-014 T-005)
2. Does the Electron build on Linux find any voices without extra system packages? (T-006)
3. The field name `course_type` against alternatives, and whether the type belongs in the course schema or the template only.
4. Where the `access` preference is set and whether it can be overridden per session.
5. How a `TACTILE` learner is involved in testing before any claim is made.
6. Whether the Custom Highlight API works in the Android WebView and Electron versions targeted, or a fallback is needed.
7. Which voice engine reports word times, or whether forced alignment is used for all voices.

## References

- PRD-013 (info stage): the code-only rule and the text-card-is-complete rule.
