---
title: "ADR-033: voice packs are generated with Qwen3-TTS, with a designed narrator"
status: "Accepted"
date: "2026-12-08"
relates_to: "PRD-023-voice-packs.md"
---

## Context

ADR-032 delivers narration as voice packs and named Kokoro and Piper as candidate engines. The owner judged on-device speech unacceptable, Piper "better but not great" and Kokoro "acceptable", and wanted a US English female narrator. Distributing a model to learners is impractical (hundreds of MB to several GB, slower than real time on this class of hardware).

## Alternatives Considered

- **Piper.** Fast and small; quality below the bar, and some voices restrict commercial use.
- **Kokoro.** Apache 2.0, small; acceptable, fixed voices only.
- **Paid cloud voices.** Good quality; cost per edit and redistribution terms.
- **Qwen3-TTS 1.7B (chosen).** Apache 2.0, can design a voice from a description and clone it; large and slow on a CPU (about ten times the audio length).

## Decision

Packs are generated on the build machine with `Qwen3-TTS-12Hz-1.7B-Base`, cloning the narrator in `voice/narrators/us-female-adult/` (designed with the VoiceDesign model; description kept beside it). Learners receive MP3 clips, never the model. This replaces the Kokoro/Piper clause of ADR-032's amendment; the rest of ADR-032 stands.

## Rationale

The owner chose this narrator by ear. Generation time is paid once per changed sentence, and the engine stays replaceable: only `voice/generate.py` knows it.

## Consequences

- The reference recording is committed (about 200 KB) because it is the narrator: it cannot be regenerated reliably. It is the one exception to "no narration audio in the repository".
- Regenerating on another machine may not give identical audio.
- MP3 was chosen because it plays in browsers, Android WebView and Electron and needs no extra tool to write.
