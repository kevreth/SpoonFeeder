---
title: "TSK-014: Narration — A Spoken Layer and a Course Type Enumeration"
prd: "PRD-014-narration.md"
created: "2026-12-07"
status: "TODO"
---

## Setup

- [ ] **T-001** Resolve the PRD's open questions with the owner
- [ ] **T-002** Pull the latest `main` and create branch `feat/014-narration`
- [ ] **T-003** Re-read ADR-019 (Pinia slide-store bridge), PRD-013 and `InfoExercise.vue`
- [ ] **T-004** Record a baseline snapshot with `yarn test:e2e:snapshot` and confirm `yarn test:diff` shows no deviations
- [ ] **T-005** Check whether the Android WebView at min SDK 23 exposes `speechSynthesis` and which voices; record in `DEC-014.jsonl`
- [ ] **T-006** Check the Electron build on Linux for available voices; record in `DEC-014.jsonl`
- [ ] **T-008** Decide how word times are produced: voice-engine output or forced alignment; record in `DEC-014.jsonl`
- [ ] **T-007** Shortlist open-source voices (for example Kokoro, Piper), check each licence and quality for the first languages, and record in `DEC-014.jsonl`

## Course type

- [ ] **T-010** Add `course_type` (`ADULT | CHILD | LANGUAGE | READING`, default `ADULT`) to the course schema and the template
- [ ] **T-020** Add a `CourseType` enumeration to `src/ts/main/course/` and carry it through course loading
- [ ] **T-030** Reject an unknown type at load time with an error naming the course
- [ ] **T-040** Add an `Access` enumeration (`STANDARD | AUDIO | VISUAL | TACTILE`, default `STANDARD`) as a locally persisted learner preference, independent of course type
- [ ] **T-050** Audit slide, exercise and control markup for semantic text, ARIA and keyboard operation as the `TACTILE` conformance target; list the gaps

## Narrator

- [ ] **T-110** Define the `Narrator` and `SpeechBackend` interfaces and the segment type in `src/ts/main/narration/`
- [ ] **T-120** Implement the Web Speech backend with feature detection and a silent fallback
- [ ] **T-130** Implement segment extraction from slide text, with the `say` override
- [ ] **T-140** Implement the narrator state machine: speak, pause, resume, skip, cancel on slide change
- [ ] **T-150** Persist the narration preference locally; default off
- [ ] **T-165** Add word timings to segments and the `ReadAlong` level preference (`OFF | SENTENCE | WORD | SYLLABLE`), defaulting to `WORD` for `READING` courses and `OFF` elsewhere
- [ ] **T-166** Implement the highlighter that marks character ranges in the rendered card without restructuring it; check the CSS Custom Highlight API on the Android WebView and Electron and record the finding; honour reduced motion and do not rely on colour alone
- [ ] **T-167** Fall back to `SENTENCE` level for on-device speech and for slides whose `say` text differs from the displayed text
- [ ] **T-160** Keep the narration code free of Vue and global state so it runs under Vitest with a fake backend

## Tests

- [ ] **T-410** Unit tests for course-type validation, the default and unknown values
- [ ] **T-415** Unit tests for the `Access` preference: default, persistence, unknown stored values
- [ ] **T-420** Unit tests for segment extraction
- [ ] **T-425** Unit tests for read-along: mapping word times to character ranges, level fallback, and a `say` mismatch
- [ ] **T-430** Unit tests for the narrator against a fake backend, including no backend present
- [ ] **T-440** Guard: no audio files are committed to the repository or included in course files
- [ ] **T-450** Implement the audio-needed rule from ADR-032 as a pure function of course type, access and preference, with tests over the full table
- [ ] **T-460** Define the voice pack: a text manifest (including per-word start, end and character range) and hash-named per-segment clips, with a build-time alignment step where the voice engine does not report word times; a `make audio` step that generates missing clips from course text with a pinned open-source voice and checks the voice licence
- [ ] **T-470** Implement the clip backend in front of the on-device backend, falling back on a missing pack or clip
- [ ] **T-480** Implement on-demand pack download and offline cache on web, Electron and Capacitor; bundle the default pack into `CHILD` and `LANGUAGE` builds as separate files
- [ ] **T-490** Choose the audio format after checking support on the Android WebView and Electron

## Docs

- [ ] **T-510** Write `docs/ctx/CTX-004-narration.md`: the segment model, the `say` override and the backend interface
- [ ] **T-520** Update the course template and schema documentation for `course_type`
- [ ] **T-530** Mark PRD-014 and this list Complete, update `REGISTRY.md`, append a `RUN.md` entry, log decisions

## Validation

- [ ] **T-900** `yarn type-check`, `yarn lint` and `yarn circular` clean
- [ ] **T-910** `make` passes with no stderr output
- [ ] **T-920** `make test` passes
- [ ] **T-930** Replay diff shows no deviations
- [ ] **T-950** Confirm the session is on the host, run `make pipeline` from `/workspace`, resolve every SpoonFeeder issue in `audit.json`
- [ ] **T-960** Commit and push the branch

Note: the shared layer is delivered with the first mode epic (PRD-018); the mode epics carry their own task lists.
