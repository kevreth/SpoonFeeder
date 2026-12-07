---
title: "TSK-014: Narration — A Spoken Layer and a Course Type Enumeration"
prd: "PRD-014-narration.md"
created: "2026-12-07"
status: "In Progress"
---

## Setup

- [ ] **T-001** Resolve the PRD's open questions with the owner
- [x] **T-002** Pull the latest `main` and create branch `feat/014-narration`
- [ ] **T-003** Re-read ADR-019 (Pinia slide-store bridge), PRD-013 and `InfoExercise.vue`
- [ ] **T-004** Record a baseline snapshot with `yarn test:e2e:snapshot` and confirm `yarn test:diff` shows no deviations
- [ ] **T-005** Check whether the Android WebView at min SDK 23 exposes `speechSynthesis` and which voices; record in `DEC-014.jsonl`
- [ ] **T-006** Check the Electron build on Linux for available voices; record in `DEC-014.jsonl` (platform order is Web, Android, Linux Electron)
- [ ] **T-009** Check `speechSynthesis` voices and the CSS Custom Highlight API in the target desktop and mobile browsers; record in `DEC-014.jsonl`
- [x] **T-008** Word times: engine timings where available, forced alignment otherwise (decided; recorded in `DEC-014.jsonl`)
- [ ] **T-007** Shortlist Kokoro and Piper voices, check each licence and quality for the first languages, ship only voices whose licence allows redistribution in the app, and record each in `DEC-014.jsonl`

## Course type

- [x] **T-010** Add `course_type` (`ADULT | CHILD | LANGUAGE | READING`, default `ADULT`) to the course schema and the template
- [x] **T-020** Add a `CourseType` enumeration to `src/ts/main/course/` and carry it through course loading
- [x] **T-030** Reject an unknown type at load time with an error naming the course
- [ ] **T-040** Add an `Access` enumeration (`STANDARD | AUDIO | VISUAL | TACTILE`, default `STANDARD`) as a locally persisted learner setting, independent of course type, with course overrides for every other setting but never for `access`
- [ ] **T-045** Add the load-time `skill` field check for `LANGUAGE` modules and exclude skipped modules from lesson, unit and mastery totals
- [ ] **T-050** Audit slide, exercise and control markup for semantic text, ARIA and keyboard operation as the `TACTILE` conformance target; list the gaps

## Narrator

- [x] **T-110** Define the `Narrator` and `SpeechBackend` interfaces and the segment type in `src/ts/main/narration/`
- [x] **T-120** Implement the Web Speech backend with feature detection and a silent fallback
- [x] **T-130** Implement segment extraction from slide text, with inline spoken-form markers; announce code and math as "code" or "formula" when unmarked; exempt code, math and tables from read-along
- [x] **T-140** Implement the narrator state machine: speak, pause, resume, skip, cancel on slide change
- [ ] **T-150** Persist the learner settings locally (audio on, read-along level, voice, speed), default off; one settings panel; course overrides applied on top
- [ ] **T-155** Narration behaviour: start on slide appearance when audio is on and cancel on Continue; read exercise stem and options; read the explanation on a wrong answer, stoppable; silent on a correct answer for sighted learners; verdict and prompt for `AUDIO` learners
- [ ] **T-165** Add word timings to segments and the `ReadAlong` level preference (`OFF | SENTENCE | WORD | SYLLABLE`), defaulting to `WORD` for `READING` courses and `OFF` elsewhere
- [ ] **T-166** Implement the highlighter: prefer the CSS Custom Highlight API; where unsupported wrap each prose word in its own element; code, math and tables are exempt; check support on Web and Android first and record it; honour reduced motion and do not rely on colour alone
- [ ] **T-167** Fall back to `SENTENCE` level for on-device speech and for slides whose `say` text differs from the displayed text
- [x] **T-160** Keep the narration code free of Vue and global state so it runs under Vitest with a fake backend

## Tests

- [x] **T-410** Unit tests for course-type validation, the default and unknown values
- [x] **T-415** Unit tests for the `Access` preference: default, persistence, unknown stored values
- [x] **T-420** Unit tests for segment extraction
- [ ] **T-425** Unit tests for read-along: mapping word times to character ranges, level fallback, and a `say` mismatch
- [x] **T-430** Unit tests for the narrator against a fake backend, including no backend present
- [x] **T-440** Guard: no audio files are committed to the repository or included in course files
- [x] **T-450** Implement the audio-needed rule from ADR-032 as a pure function of course type, access and preference, with tests over the full table
- [ ] **T-460** Define the voice pack: a text manifest (including per-word start, end and character range) and hash-named per-segment clips, with a build-time alignment step where the voice engine does not report word times; a `make audio` step that generates missing clips from course text with a pinned open-source voice and checks the voice licence
- [ ] **T-470** Implement the clip backend in front of the on-device backend, falling back on a missing pack or clip
- [ ] **T-480** Implement on-demand pack download and offline cache on web, Electron and Capacitor, with packs hosted as static files next to the web app; bundle the default pack into `CHILD`, `LANGUAGE` and `READING` builds as separate files
- [ ] **T-490** Choose the audio format by testing Opus, AAC and MP3 in the order Web, Android, Linux Electron, defaulting to the smallest that plays on Web and Android

## Docs

- [x] **T-510** Write `docs/ctx/CTX-004-narration.md`: the segment model, the inline spoken-form markers and the backend interface
- [x] **T-520** Update the course template and schema documentation for `course_type`
- [ ] **T-530** Mark PRD-014 and this list Complete, update `REGISTRY.md`, append a `RUN.md` entry, log decisions

## Validation

- [ ] **T-900** `yarn type-check`, `yarn lint` and `yarn circular` clean
- [ ] **T-910** `make` passes with no stderr output
- [ ] **T-920** `make test` passes
- [ ] **T-930** Replay diff shows no deviations
- [ ] **T-950** Confirm the session is on the host, run `make pipeline` from `/workspace`, resolve every SpoonFeeder issue in `audit.json`
- [ ] **T-960** Commit and push the branch

Note: the shared layer is delivered with the first mode epic (PRD-018, `TSK-018-narration-read-aloud.md`, whose Shared layer section lists the tasks above by ID); the other mode epics carry their own task lists.
