---
title: "TSK-028: Course Builds"
prd: "PRD-028-course-builds.md"
created: "2026-12-14"
status: "TODO"
---

## Setup

- [ ] **T-001** Record what the local `src-capacitor/android` project has that a freshly generated one lacks
- [ ] **T-002** Add the course settings file and its rules: unique app IDs, valid ID characters, folders exist

## Course build

- [ ] **T-010** Select a course build explicitly, apart from `COURSE`
- [ ] **T-011** Ship only the course's and its shared folders' runtime files, with a one-course `listing.yml`
- [ ] **T-012** Include only its animated scenes and voice pack
- [ ] **T-013** Ignore the saved course choice
- [ ] **T-014** Page title from the settings

## Android

- [ ] **T-020** Generate the project when missing and write app ID, name, version and icon into it
- [ ] **T-021** Signed release app bundle and APK, with the key read from outside git
- [ ] **T-022** Keep each course's output in its own folder

## One command

- [ ] **T-030** `make` target that builds web and Android for one course, and one for all listed courses
- [ ] **T-031** Check the output for other courses' files and authoring files, and fail if any are found
- [ ] **T-032** Document building, signing and serving in `README.md`

## Validation

- [ ] **T-090** `make` passes
- [ ] **T-091** Web and Android builds of `history` and `cdl.wa` pass the output check
- [ ] **T-092** E2E: a built course opens its own course with another saved as the choice
- [ ] **T-093** Owner installs both on one device and creates the release signing key
- [ ] **T-094** `make pipeline` — no open issues
