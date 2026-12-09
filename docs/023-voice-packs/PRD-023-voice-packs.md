---
title: "PRD-023: Generated Voice Packs — Qwen3-TTS Narration for Big History"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-08"
status: "Complete"
priority: "1 (on-device voice judged unacceptable)"
---

## Problem

Narration (PRD-018) used the device's speech engine, which on the owner's machine is eSpeak: robotic and too fast.

## Scope

**In:** a generator for voice packs (ADR-032, ADR-033); a narrator voice for adult courses; playing clips in the app with on-device speech as fallback; written-to-spoken rules for units of time and gap numbers; the pack for the `history` course; web delivery.

**Out:** a children's variant of the voice; other courses' packs; offline pre-download and download progress; packs for Android and Electron builds (they need a hosted URL); syllable-level read-along; hosting or deploying.

## Design

- `make voice VOICE_COURSE=<name> VOICE_PYTHON=<python>` lists the course's segments through the app's own loader, then generates missing clips into `voice-packs/<name>/` (git-ignored).
- `manifest.json` maps each written segment text to a clip. Options are shuffled on screen, so "1." and the answer are separate clips.
- The app fetches the manifest on first speech only, so audio off loads nothing. A missing pack or clip falls back to on-device speech.
- A new slide is read after a silence (`startDelay`, default 1 s) so the learner can settle. If the browser blocks autoplay, the clip waits for the first click or key press.
- Word read-along: `voice/align.py` force-aligns each clip (torchaudio wav2vec2) and stores word times in the manifest; the app marks the current word. `SYLLABLE` behaves as `WORD`.
- Defaults: read aloud on, read-along `WORD` (owner, 2026-12-08). This replaces the "off by default" rule of PRD-014 and ADR-032.
- The learner's speed sets the playback rate. The voice setting applies to the fallback only.
- Web builds (SPA, PWA) copy `voice-packs/`; installed apps carry none (ADR-032).

## Success Criteria

- Every segment of `history` has a clip, and the app plays it when audio is on.
- Editing one sentence regenerates only that clip.
- The owner accepts the narration by ear.

## Testing

Unit tests for the spoken-form rules, the clip list, and the clip player (playback, fallback, cancel). An end-to-end check that a clip is requested with audio on. Listening is manual.
