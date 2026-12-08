---
title: "TSK-023: Generated Voice Packs"
prd: "PRD-023-voice-packs.md"
created: "2026-12-08"
status: "In Progress"
---

## Setup

- [x] **T-001** Branch `feat/023-voice-packs`
- [x] **T-002** Commit the narrator reference, its text and description

## Implementation

- [x] **T-010** Keep decimals whole in sentence splitting
- [x] **T-020** Spoken-form rules for units of time and gap numbers
- [x] **T-030** Clip list through the course loader; `make voice`; generator
- [x] **T-040** Clip backend with on-device fallback; wire into the app
- [x] **T-050** Serve packs in dev and copy them into web builds
- [x] **T-060** Generate the `history` pack (97 clips, 342 s of audio, 2.5 MB)

## Validation

- [x] **T-900** `make` and `yarn test:e2e` pass
- [x] **T-910** `make pipeline` from `/workspace`; no open SpoonFeeder issues
- [ ] **T-920** Owner listens to the course (`COURSE=history quasar dev`, Read aloud on)
