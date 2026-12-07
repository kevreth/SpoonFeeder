---
title: "PRD-021: Speech Critique Service — Community and Expert Feedback on Recorded Speech"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-07"
status: "Deferred"
priority: "6 — stub; a separate product, not a narration feature"
---

## Problem

`LANGUAGE` courses (PRD-016) have speaking modules, but the app has no speech recognition and cannot tell whether the learner spoke correctly. The owner intends an online service where learners upload recorded speech and others critique it, through the community or through expert advice.

## Scope

**In scope (to be designed):**
- An online service for uploading recorded speech and receiving critique.
- Community critique, and expert critique.
- Connecting speaking modules in `LANGUAGE` courses to the service.

**Out of scope:**
- Any change to the narration epics: PRD-016 defers speaking modules until this service or another feedback route exists.
- Speech recognition and automated pronunciation scoring.

## Design

To be written. It needs a hosted backend, accounts and storage, which the app has not had, and a model for how critique reaches the learner, since it will arrive hours or days after the upload.

## Success Criteria

To be written once the design is agreed.

## Testing

To be written once the design is agreed.

## Open questions

1. **Privacy.** Recordings of a voice are personal data, and recordings from children or from other countries bring added legal duties. What is kept, for how long, and how is consent and deletion handled?
2. **Moderation.** What rules, reporting and abuse handling are needed when strangers critique each other?
3. **Reviewers.** Is there enough active community to respond, and how are experts found, vetted and paid?
4. **Cost and funding.** Hosting, storage and expert time are real costs that the app does not carry today. Who pays?
5. **Offline and accounts.** The app works offline with no accounts. How does it behave without a connection, and what is the minimum account needed?
6. **Age.** Is the service open to children, and if so under what protections?
