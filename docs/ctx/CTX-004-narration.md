---
title: "CTX-004: Narration — segments, inline markers, spoken forms and the backend interface"
updated: "2026-12-07"
relevant_to: "PRD-014, PRD-018"
---

How the narration code in `src/ts/main/narration/` works. It is framework-agnostic: no Vue and no global state, so it runs under Vitest with a fake backend. The Vue side is `src/vue/composables/useNarration.ts` (shared narrator and reactive settings) and `src/vue/components/narration/NarrationControl.vue`.

## Segments

Slide HTML is converted to plain spoken text (`htmlToSpoken`) and split into sentence segments (`toSegments`). A `Segment` has `text`, `role` (`text | announce | option | explanation | verdict | prompt`), an optional `lang`, and `start`/`end` character offsets into the spoken text (-1 when there is none, as for options and prompts).

Code, tables and math are not read. Each is replaced by an announcement: `<pre>` and `<code>` say "code", `<table>` says "table", and math (`\( \)`, `\[ \]`, `$$ $$`, or an element with a `math`, `arithmatex` or `stem` class) says "formula". Scripts and styles are dropped. An image's `alt` text is spoken.

## Inline spoken-form markers

An author supplies a spoken form for a span by putting `data-say` on an element in the slide text, for example `<span data-say="x squared">x²</span>`. The span is spoken as its `data-say` value, and the words around it are unchanged, so word-level read-along stays possible for them. In AsciiDoc source, write the span as a passthrough: `+++<span data-say="x squared">x²</span>+++`. `data-say` is read only by the app narrator. A screen reader ignores it, and `aria-label` is not used to author it: `aria-label` is meant for naming interactive elements and landmarks and is unreliable on a plain span. For screen-reader users, `applySpokenForms` (called from `postRender`) gives each marked span `role="math"` or `role="img"` and an `aria-label` with the same words, so both listening modes speak identically. It applies wherever `postRender` runs; components that do not call it are not covered. The marker syntax is my choice and is open to change before the audio-only epic relies on it (PRD-017).

## Spoken form per exercise type (`spokenForm`)

| Type | Spoken |
|---|---|
| `info` | the text |
| `mc`, `ma`, `ema`, `bool`, `select` | the stem, then each option as "1. …", "2. …" |
| `gap`, `cloze-text` | the stem with each blank spoken as "blank" |
| every other type | the stem only |

An image option is named from its file name ("school-bus.png" is "school bus").

## Narrator behaviour (`Narrator`)

- `onSlide` speaks the stem and options when a slide appears. It does nothing when audio is off or no backend exists.
- `onAnswer(slide, correct)`: a wrong answer reads the explanation. A correct answer is silent. For `access = AUDIO`, the verdict ("Correct." or "Incorrect.") is spoken first and "Press Continue to go on." last.
- `cancel` stops speech at once. Continue, a slide change and the stop button all call it.
- `pause`, `resume` and `replay` are available from the control.
- The narrator never advances a slide and never disables or delays Continue.

## Settings

`LearnerSettings`: `audioOn` (default on), `readAlong` (default `WORD`), `voice`, `speed` (0.5 to 2), `startDelay` (seconds of silence before a new slide is read; default 1, 0 to 10; not applied to replay or answer explanations), `access`. They are stored locally under `narrationSettings`; invalid stored values fall back to defaults. `effectiveSettings` applies course overrides on top, for every field except `access`.

`parseCourseType` reads `course_type` from `course.yml` (default `ADULT`) and fails naming the course on an unknown value. `audioNeeded(type, access, audioOn)` implements the ADR-032 table.

## Course overrides

An optional `narration:` map in `course.yml` may set `audio_on`, `read_along`, `voice`, `speed` and `start_delay`. `parseCourseOverrides` validates it at load and fails naming the course on `access`, an unknown key or a bad value. The overrides are held in `courseOverrides` and applied by `effectiveSettings`.

## Backend interface

`SpeechBackend` has `speak(segment, {voice, speed})` returning a promise that resolves when the utterance ends or is cancelled, plus `pause`, `resume` and `cancel`. `createWebSpeechBackend` wraps `speechSynthesis` and returns `null` where the platform has none.

## Read-along (sentence level)

`findSentenceRange` locates a spoken sentence in the displayed text, ignoring code, tables, scripts, math and marked spans, and `markSentence` highlights it with `CSS.highlights` under the name `sf-read-along`. The style adds an underline as well as a background so colour is not the only cue. A sentence that is not displayed verbatim is not marked. It applies only when the read-along setting is not `OFF`, and only to `text` segments.

## Not built yet

Voice packs and the clip backend, word timings, word-level read-along and the wrapping fallback where the CSS Custom Highlight API is missing, the `LANGUAGE` instruction-language setting, and the platform checks on Android and Electron. They are listed as open in `TSK-014` and `TSK-018`.

## Voice packs (PRD-023, ADR-033)

- Generate: `make voice VOICE_COURSE=history VOICE_PYTHON=/path/to/venv/bin/python` (packages in `voice/requirements.txt`; set `HF_HOME` to choose where models are stored). A CPU needs about ten times the audio length.
- Output: `voice-packs/<course>/` with `manifest.json` (written segment text to MP3), not committed.
- Written-to-spoken rules: `src/ts/main/narration/pronounce.ts`. Changing a rule or a sentence regenerates only the affected clips.
- Playback: `clipBackend.ts`; missing pack or clip falls back to on-device speech.
- Narrator: `voice/narrators/us-female-adult/` (reference recording, its exact words, design description).
