---
title: "PRD-028: Course Builds — Each Course Distributed as Its Own Web and Android App"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-14"
status: "Active"
priority: "3 (after PRD-027 unless the owner says otherwise)"
---

# PRD-028: Course Builds

## Problem

Each course is meant to be distributed as an independent instance. Setting
`COURSE` only changes which course a build opens first:

- Every build ships every course, including shared authoring files such as
  `facts.yml`, so anyone can download all of them.
- A course choice saved in the browser overrides the build's course, and the
  course selector that could undo it is hidden.
- The Android app ID and name are fixed, so installing a second course replaces
  the first.
- The Android project is generated and not in git, so its settings have no
  tracked home, and only a debug build is scripted.

No learners use the app yet, so no saved progress has to be carried to new web
addresses or app IDs.

## Scope

**In:**

- A tracked settings file naming each distributable course.
- A course build for web and for Android that contains only that course.
- One command that builds both and checks the result.
- A signed Android release build.

**Out:**

- Transferring saved progress.
- Hosting, DNS, automated deployment and store listings.
- Turning the course selector on.
- iOS, desktop and installable web apps (PWA).
- Hosting several courses under paths of one address.
- Removing the second copy of course files inside a build.

## Settings

One entry per distributable course:

| Field | Meaning |
|---|---|
| folder | Folder under `src/courses` |
| name | Shown as the page title and Android app name |
| appId | Android application ID, unique, letters, digits, `.` and `_` only |
| version | Android version name and version code |
| shared | Other course folders whose files the course uses, e.g. `cdl.common` |
| icon | Optional Android icon resources; the default icon otherwise |

The first entries are `history` and `cdl.wa`. A course with no entry cannot be
built for distribution.

## Course build

A course build is selected explicitly; `COURSE` alone keeps its present
meaning. Development builds still contain every course and honor a saved
choice, which the browser tests depend on.

A course build:

- opens its course and ignores any saved choice;
- lists only its course in `listing.yml`;
- ships only the files the app reads from its folder and its shared folders, not
  authoring files;
- includes only its own animated scenes and voice pack;
- takes its page title from the settings.

Which builds carry audio does not change (ADR-032).

## Web

Each course is served from the root of its own address (a subdomain per
course), so saved data is separate and no paths change.

## Android

The Android project stays generated and untracked; each build writes the app ID,
name, version and icon into it (ADR-038). `namespace` does not change. A build
must work from a clean checkout, so anything edited by hand in today's local
project has to become part of the script.

A release build produces a signed app bundle and APK. The signing key and its
passwords come from untracked files or the environment and are never committed.

## Success Criteria

- One command builds the web and Android forms of a listed course.
- The output contains no other course's files, scenes or voice pack, and no
  authoring files.
- With another course saved as the choice, a course build still opens its own.
- Two courses install side by side on one Android device.
- A release build is signed, and no key or password is in git.
- Development builds and the browser tests behave as before.

## Testing

Unit tests of the settings rules and file selection; a check of the built output
for every listed course; a browser test against a built course; the Android
build from a clean checkout.
