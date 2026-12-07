---
title: "PRD-016: Narration Mode 2 — Second-Language Learners"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-07"
status: "Deferred"
priority: "5 — needs the LANGUAGE course type, the narrator and read-along from PRD-014 and PRD-018"
---

## Problem

Students learning a second language need to hear words and sentences in the target language, with text to connect sound to spelling. Like the child courses, this is a new course type, not an adaptation of the adult courses. The first audience is Spanish speakers learning English.

## Scope

**In scope:**
- The `LANGUAGE` course type (PRD-014) and its slide handling.
- A **language tag on every spoken segment**, so the right voice is chosen: the target language (English) for the material being taught, and the learner's language (Spanish) for instructions and explanations.
- **Instruction language as a learner setting** with two values: `IMMERSION` (instructions in the target language) and `NATIVE` (instructions in the learner's language). Each instructional slide carries both versions: `txt` holds the target-language version and stays the save key, and an optional `native` field holds the learner-language version. A slide with no `native` shows `txt` in both settings.
- A required **`skill` field on every module** (`listening | speaking | reading | writing`), checked at load time.
- **Access rules for the four skills** (with PRD-017 and PRD-019): for `VISUAL`, listening and speaking modules are skipped and reading and writing stay; for `AUDIO`, listening and speaking stay and reading and writing are converted to audio-only forms; skipped modules are excluded from lesson, unit and mastery totals so 100% stays reachable.
- Read-along at word level, and at syllable level where the target language supports it and the course enables it.
- Audio as needed under ADR-032: `LANGUAGE` is needed at `STANDARD` and `AUDIO`, never at `VISUAL` or `TACTILE`.

**Out of scope:**
- **Speaking modules.** The app has no speech recognition, so a speaking module cannot be evaluated. The `speaking` skill and the skip rule exist, but no speaking content is authored until the speech-critique service (PRD-021) or another feedback route exists.
- Pronunciation scoring and speech recognition.
- Adapting any adult course.
- Machine translation of course text: both versions are authored.

## Design

1. **Segments.** A segment carries text, role and a BCP 47 language tag (`en`, `es`). The target-language material is tagged by the author inline, and the rest takes the instruction language. The narrator picks a voice per tag and falls back to on-device speech with the same tag.
2. **Instruction language.** The learner setting chooses which of `native` and `txt` is displayed and spoken for instructional text. The setting can change at any time, and read-along follows the displayed text.
3. **Skills.** Every module has a `skill`, and `access` reads it to skip or convert modules. `LANGUAGE` courses are new, so nothing needs retrofitting.
4. **Voices.** Both languages need voices from the shortlisted engines (PRD-014); English and Spanish are both widely covered, and each voice's licence is checked before use.
5. **Both Latin script.** Spanish and English share a script, so answer evaluation uses the existing exercise rules without script handling.

## Success Criteria

- A learner can complete a reading and writing lesson in either instruction language, hearing English target items in the English voice and Spanish instructions in the Spanish voice.
- Changing the instruction language changes the displayed and spoken instructions without losing progress.
- A `LANGUAGE` module with no `skill`, or an unknown one, fails to load with a located error.
- With `VISUAL` access no listening or speaking module is shown and progress is not penalised.
- No speaking content is required for a course to complete.

## Testing

- Unit tests for the `skill` check, instruction-language selection with and without `native`, per-segment language tags, and progress totals with skipped modules.
- Unit tests for voice selection per language tag with a fake backend.
- A manual check that English and Spanish voices exist on each platform.

## Resolved questions

1. The first pair is Spanish speakers learning English.
2. Instruction language is a learner setting, and slides carry both versions.
3. Each module has a required `skill` field.
4. Speaking modules are deferred to PRD-021.
