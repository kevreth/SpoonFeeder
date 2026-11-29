---
title: "TSK-002: Global jQuery Removal — Course-Content load() Migration"
prd: "PRD-002-global-jquery-removal.md"
created: "2026-06-05"
status: "Done"
---

# TSK-002: Global jQuery Removal — Course-Content `load()` Migration

Follow-up to TSK-001. PRD-001 and PRD-003 (npm `jquery` removal) are complete.
Execute top-to-bottom.

---

## Inventory

- [x] **T-010** Confirm the full surface before changing anything
  - `grep -rn "\$(\|jQuery\|\.load(" src index.html` and classify each hit as jQuery vs false positive (e.g. `SoundPool.load()` in `android/course.yml` is NOT jQuery)
  - Produce the authoritative list of `course.yml` files using `$('#…').load(…)` and any `.html` course assets using jQuery
  - Result: 9 `course.yml` files (list below), the test-course cosmology HTML, and one hit the PRD missed: `src/ts/main/slide/adoc2html.ts` generates `$('#html0').load(...)` for every `html=<file>` directive. `bash/` `$(...)` hits are shell text, not jQuery. `InfoExercise.vue` only mentioned jQuery in a comment.

## Shared helper

- [x] **T-020** Add a framework-free `sfLoad(selector, url)` helper
  - `fetch(url).then(r => r.text()).then(html => { const el = document.querySelector(selector); if (el) el.innerHTML = html; })` returning the promise (so callers can chain)
  - Expose it globally (boot file assigning `window.sfLoad`, or a small inline script in `index.html`) so course YAML inline scripts can call it
  - Unit-test the helper (mock `fetch`, assert target element receives the fragment, missing element is a no-op)
  - Implemented in `src/ts/main/dom/sfLoad.ts`, exposed via boot file `src/boot/sfLoad.ts` (registered in `quasar.config.cjs`). Unlike a bare `innerHTML` assignment it ignores non-2xx responses and re-creates fragment `<script>` elements, matching jQuery `.load()`. Tests: `src/ts/test/dom/sfLoad.test.ts`.

## Course migration

- [x] **T-030** Migrate the simple `course.yml` pattern across the 9 courses (`express`, `node`, `typescript`, `kotlin`, `kubernetes`, `template`, `react`, `kafka`, `quasar`)
  - Replace `<script>$('#table0').load("…")</script>` with `<script>sfLoad('#table0', "…")</script>`
  - Leave `android/course.yml` untouched (false positive)
  - Also migrated the `adoc2html.ts` generator and added a test in `handlebars.test.ts`. **Pre-existing issue, not fixed:** `src/courses/english/english.html` does not exist (removed in commit 75981b0), so these nine tables already rendered nothing before this change. **Follow-up 2026-11-30:** the nine dead `table0` info slides were then removed outright (DEC-002); `sfLoad` is now used only by the `html=<file>` generator.

- [x] **T-040** Migrate `src/courses/test/big.history.timeline.highlight.cosmology.html`
  - `$(function(){…})` → `document.addEventListener('DOMContentLoaded', …)`
  - `$('#sel')` reads → `document.querySelector('#sel')`
  - `$('#html0').load(file, cb)` → `sfLoad('#html0', file).then(cb)`

## Remove jQuery

- [x] **T-050** Remove the global jQuery
  - Delete `<script src="lib/jquery.min.js" inline=""></script>` from `index.html`
  - Delete the `lib/jquery.min.js` source asset (build outputs in `dist/` and `src-capacitor/` regenerate)
  - Verify no `$(` / `jQuery` reference remains in `src/` or `index.html`

## Validation

- [x] **T-060** Add/extend a Cypress spec that loads a `sfLoad`-using course and asserts the injected fragment renders (`cypress/e2e/sfload.cy.ts`, uses the test course's cosmology slide; also asserts `$`/`jQuery` are undefined. Cypress files are gitignored, so the spec was added with `git add -f`)
- [x] **T-070** ✓ `yarn test:all` — 0 failures (type-check, lint, 371 unit tests, and 7 Cypress e2e tests all pass; `make` passes)
- [x] **T-080** Manual smoke: one migrated course per pattern renders its table/reference content identically; cosmology timeline behaves identically
  - Verified in a real browser by `sfload.cy.ts` for the cosmology timeline (injection, post-load highlight, no global `$`/`jQuery`). The nine `table0` slides have no target to render (see T-030 note); `sfLoad` treats the missing file as a no-op, covered by unit test.
- [x] **T-090** Differential replay snapshot unchanged (content migration must not affect persistence)
  - `yarn test:diff` reports one deviation, the `ts` (wall-clock save timestamp) of the `course 1` save in `local.test`. Run on `main` it reports the identical deviation, so it is pre-existing and not caused by this epic (the differ does not normalise timestamps; the baseline is stale). Baseline left untouched.
