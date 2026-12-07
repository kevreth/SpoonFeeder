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

A separate product, the speech critique service (PRD-021), is a possible later route for speaking practice and is not part of this epic.

Modes 1, 2 and 6 cannot be produced by adding narration to the adult courses. They need new course types with their own content. Mode 3 must work for every course type. Mode 4 is narration added to existing content.

## Scope

**In scope (this epic):**
- A **course type** enumeration, `ADULT | CHILD | LANGUAGE | READING`, declared in `course.yml` and defaulting to `ADULT` so every existing course is unchanged.
- An **access** enumeration, `STANDARD | AUDIO | VISUAL | TACTILE`, a learner setting that is independent of course type (see Design).
- A **narrator**: a framework-agnostic service in `src/ts/main/narration/` that turns a slide into speakable segments, speaks them, and cancels on slide change, behind an interface with a replaceable speech backend.
- **Voice packs**: generated audio delivered separately from course files, one pack per course per voice, chosen by the rule in ADR-032.
- An **on-device speech backend** using the platform text-to-speech (the Web Speech API in the browser and Electron, the system engine under Capacitor), with feature detection and a silent fallback.
- **Learner settings** with course overrides (see Design), persisted locally, with narration off by default.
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

### Settings

Settings are two layers: **learner settings** (`access`, audio on, read-along level, voice, speed), set in one settings panel and stored locally on the device, and **course overrides**, declared by the course. Precedence: `access` is the learner's alone and no course can override it, so a course cannot send audio to a deaf learner or show text to a blind one. A course may override every other setting (for example, `READING` sets read-along to word level), and the learner can change those inside the course. Learners control the voice and the speed; pitch and volume are left to the device. In `LANGUAGE` courses a learner setting chooses the instruction language (`IMMERSION | NATIVE`, PRD-016). A learner using `AUDIO` access also chooses between screen-reader mode and app-narrator mode (PRD-017).

### Spoken text

- **Starting a slide.** With audio on, narration starts by itself when an info slide appears and stops when the learner continues. It never advances the slide and never delays or disables Continue.
- **Exercises.** The question stem is read automatically, followed by the options for types that have them.
- **After an answer.** A wrong answer reads the explanation (`exp`) automatically, and the learner can stop it. A correct answer is silent for learners who can see the screen. `AUDIO` learners also hear the verdict and a spoken prompt, since they cannot see that feedback appeared.
- **Code, math and tables.** Without an override they are announced as "code" or "formula" and skipped. Authors mark a spoken form with **inline markers** inside the text, so the rest of the text keeps word-level read-along. Code, math and tables are exempt from read-along highlighting.
- **The stage.** Narration and read-along are independent of the info stage of PRD-013: speech starts when the slide appears and does not wait for the scene.

### Read-along

**Read-along** is the user-facing name for marking the text being spoken while the audio plays. The technical description, used in code and docs, is **synchronized highlighting**.

- **Levels** (a learner preference, default off except in `READING` courses where it defaults to word): `OFF`, `SENTENCE`, `WORD`, `SYLLABLE`.
- **Who uses it:** adults at `STANDARD` with audio on, including adults with limited literacy (PRD-018); `LANGUAGE` learners (PRD-016); children in `READING` courses (PRD-020). It does not apply to `CHILD` courses, which show no text, to `AUDIO` learners, who see none, or to `VISUAL` learners, who have no audio.
- **Timings:** word times are produced at build time (see below) and stored as text in the voice pack manifest (ADR-032): start, end and character range per word. `SYLLABLE` additionally needs phoneme times and a syllable split per language, is approximate for English, and is scoped to `LANGUAGE` and `READING` courses.
- **On-device speech** gives only `SENTENCE` level, because word boundary events are unreliable across engines and voices.
- **Rendering:** the highlighter prefers the CSS Custom Highlight API, which marks ranges without changing the markup. Support in the target WebViews is checked first. Where it is missing, each word of the prose is wrapped in its own element. Code, math and tables are exempt either way.
- **Text must match speech:** inline markers (not a whole-slide replacement) carry the spoken form of a span, so words outside the markers keep word-level highlighting; the marked span is highlighted as a unit.
- **Word times:** from the voice engine where it reports them, and by forced alignment of the finished clip otherwise.
- **Accessibility:** the mark must not rely on colour alone and must respect reduced motion.

### Access

`access` is a learner preference, stored locally, not a course property, and it combines with any course type. The values name the channel the learner uses, not the person.

| Value | Channel | Mode |
|---|---|---|
| `STANDARD` | Sight and hearing as the course was written | default; narration optional (PRD-018) |
| `AUDIO` | Sound only; no displayed text | PRD-017 |
| `VISUAL` | Sight only; nothing depends on sound | PRD-019 |
| `TACTILE` | Touch, through a refreshable braille display driven by a screen reader | conformance target, no mode of its own |

`TACTILE` is for braille-reading learners. It is delivered by semantic text, correct ARIA and complete keyboard operation, which any screen reader and braille display then use. It cannot be tested here without a braille display, so it is a conformance target and is not claimed to work until it has been tried with one.

For language courses each module carries a required `skill` field (`listening | speaking | reading | writing`), checked at load time, and the four skills interact with `access`: for `VISUAL` the listening and speaking modules are skipped and reading and writing stay; for `AUDIO` listening and speaking stay and reading and writing are converted to audio-only forms. Modules skipped for a learner are excluded from lesson, unit and mastery totals, so 100% stays reachable.

### The narrator

A slide becomes a list of **segments**: a piece of text, a language tag, and a role (heading, sentence, option, label). Segments come from the slide's own text, with an optional `say` override where the written form is not speakable (math, code, tables, abbreviations). The narrator speaks one segment at a time, reports which is current so the display can highlight it, and can pause, resume, skip and cancel. Changing slide cancels speech at once.

### Coordination

- The info stage is `aria-hidden` and is unaffected; narration reads the text card, which is already a complete statement of the content.
- Narration is not a screen reader. It must not announce through live regions in a way that doubles with a screen reader; mode 3 defines that boundary.

### Accessibility requirement and testing

The owner requires that every course support audio-only access (PRD-017); this applies to existing courses too, so the retrofit is part of that epic. User testing with blind, deaf and braille-display users is best effort and not a release gate, so no document or interface claims more than has been checked: the wording is "built to the standard, not user-tested" until a user in the group has tried it. WCAG is the technical benchmark to be confirmed.

### Known gaps

Three groups are not served and no mode is planned: deafblind children who do not read braille, pre-literate deaf children, whose `CHILD` courses depend on spoken words, and learners whose first language is a sign language and who need reading-level help (signing avatars and sign-language video were considered and are not planned: avatar acceptance among signers is mixed and the data needs fluent authors). A course for them would be a different course, built with specialists in deaf and deafblind education. The docs say so plainly and the app does not claim otherwise.

### Audio delivery

See ADR-032. In short: audio is never in the course files; `CHILD` and `LANGUAGE` builds ship the default voice pack as separate files; `ADULT` builds ship none and download a pack when a learner is `AUDIO` or turns audio on; `VISUAL` and `TACTILE` learners never get audio. Packs are build outputs, not committed, and are hosted as static files next to the web app, fetched on demand and cached for offline use. Voices are shortlisted from Kokoro and Piper and each voice's licence is checked before use. The clip format is chosen by testing in the order Web, Android, Linux Electron, defaulting to the smallest format that plays on Web and Android. Extra voices are optional downloads, at no cost where an open-source voice with a suitable licence is used.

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

## Resolved questions

1. **Field name:** `course_type`.
2. **Settings:** learner settings plus course overrides; `access` is the learner's alone.
3. **Inline markers** carry spoken forms inside the text.
4. **Platform check order:** Web, Android, Linux Electron. Whether each exposes speech voices is still to be checked (TSK-014 T-005, T-006, T-009).
5. **Highlighter fallback:** wrap prose words; code, math and tables exempt.
6. **Word times:** engine timings where available, forced alignment otherwise.
7. **`TACTILE`:** braille-reading learners only; a target, not a claim.
8. **Every course supports audio-only access;** both screen-reader and app-narrator modes are offered (PRD-017).
9. **User testing** is best effort with no release gate.
10. **Review prompts** are narrated like lesson exercises (TSK-018).
11. **Child and reading courses** use existing `mc` with `svg=` options (PRD-015, PRD-020); there is no new exercise type.
12. **Speaking modules** are deferred to a separate service (PRD-021).

## Open questions

1. Does the Android WebView at the project's minimum SDK expose the Web Speech API, or is a Capacitor text-to-speech plugin needed? (T-005)
2. Does the Electron build on Linux find any voices without extra system packages? (T-006)
3. Does the CSS Custom Highlight API work in the Android WebView and Electron versions targeted? (T-166)
4. Which audio format plays on Web and Android? (T-490)
5. Which Kokoro and Piper voices have licences that allow redistribution in the app? (T-007)

## References

- PRD-013 (info stage): the code-only rule and the text-card-is-complete rule.
- ADR-032 (audio delivery).
