---
title: "ADR-038: Course builds are configured by one settings file; the Android project stays generated"
status: "Accepted"
date: "2026-12-14"
relates_to: "PRD-028-course-builds.md"
---

## Context

Each course is to be distributed as its own web app and Android app. The builds
differ in content, name, app ID, version and icon. `src-capacitor/android/` is
generated and ignored by git, so nothing set inside it is reproducible.

## Alternatives Considered

| Option | For | Against |
|---|---|---|
| Track the Android project and define a Gradle flavor per course | Standard Android practice | Commits generated code; each course is declared in Gradle and again for the web build |
| Keep one Android project per course | Nothing is rewritten | Many copies of generated code to upgrade |
| **One tracked settings file; each build writes into a generated project** | One place to add a course, used by web and Android | The script depends on the layout of the generated files |

## Decision

A tracked settings file lists the distributable courses. The web build and the
Android build both read it, and the Android build writes app ID, name, version
and icon into the generated project before compiling.

## Rationale

Adding a course is one entry, and web and Android cannot disagree about what a
course contains.

## Consequences

- A Capacitor upgrade that moves those settings breaks the script, so the build
  must fail when it cannot find what it replaces.
- Gradle flavors can still be adopted later without changing the settings file.
