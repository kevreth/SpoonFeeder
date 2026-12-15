# Run Log

Append-only session log. One entry per non-trivial commit set.

---

## 2026-06-05 | SpoonFeeder feat/001-quasar-conversion | 001-quasar-conversion

**What changed:** Implemented epic 001 (Quasar conversion of the exercise
rendering layer), re-scoped to the **main quiz path** after discovering the
review system (ADR-018) still depends on the legacy renderer (ADR-023; new
PRD-003 created for review conversion + legacy/dep removal).

- Foundation: `tokens.css`, `ContinueButton`, `FeedbackStatement`,
  `processOptions` (+tests), Pinia `slideStore` (+tests).
- Core: `SlideDispatcher` decoupled from the DOM → drives `useSlideStore`
  (ADR-019); `IndexPage` renders via a `<component>` switcher with a legacy
  fallback for not-yet-converted types; Vue end screen + start-over.
- Components (all 9 types via Vue): `ChoiceExercise` (mc/ma/bool), `InfoExercise`
  (info + title/nav slides), `SelectExercise`, vocab (verified via mc children),
  `GapExercise` + `SortExercise` (vue-draggable-plus; gap is click-to-place +
  drag), `ImapExercise` (SVGInjector).
- `cypress/e2e` updated in lockstep (data-cy hooks) across `functions.ts`
  (example journey) and `review.cy.ts`; legacy selectors kept for the retained
  review-session renderer.
- Pinia was never installed (quasar.config `sourceFiles.store` pointed at a
  nonexistent path) — fixed.
- Differential replay (T-230): verified storage state is byte-identical to
  pre-implementation `main` (modulo ts); refreshed the stale baseline.

**Gates:** every phase + final `yarn test:all` green — type-check, lint,
306 unit, 6 e2e.

**Deferred (PRD-003):** convert the review path to the new Vue components, then
remove npm `jquery`/`@types/jquery`, `gsap`, `mobile-drag-drop`, the
`makeSlidesStrategy*`/`createHtml*`/`createPageContent` files, and `#content`.

**Not pushed:** commits are local only (no git credentials in the container).

**Next session:** push from host; run host pipeline (`make pipeline`) +
resolve `dashboard/audit.json`; then epic 003.

---

## 2026-06-05 | SpoonFeeder feat/003-review-vue-conversion | 003-review-vue-conversion

**What changed:** Implemented epic 003 — converted the **review path** to the
PRD-001 Vue components and removed the legacy imperative renderer entirely.

- Review: `ReviewSession.vue` now renders review slides through the shared
  `EXERCISE_COMPONENTS` switcher (extracted to
  `src/vue/components/exercise/exerciseComponents.ts`, also used by
  `IndexPage`), holding a local index + result tally; deleted
  `ReviewSessionController` (the `slide.conclude` monkey-patch + `makeSlides`
  DOM render). Review collects `{slideTxt, correct, total}` via `slide.evaluate()`
  on Continue and never calls `slide.saveData()`. `review.cy.ts` updated to the
  component `data-cy` hooks.
- Legacy renderer removed: deleted all `makeSlidesStrategy*.ts`, `createHtml*.ts`,
  `createPageContent.ts`, `conclude/conclude.ts`, and the dead `buttons.ts`/
  `explainIcon.ts`. Dropped `makeSlides`/`decorate`/`mark`/`conclude` from the
  `Slide` base, `SlideType`, `SlideInterface`, all 9 slide types and factories
  (constructor now `(type, evaluateStrategy, resultType)`). Removed the
  `#slide`/`#content` divs from `IndexPage` (now `.sf-slide-surface`).
- Deps removed: npm `jquery` + `@types/jquery` (swapped `saveData.ts` `$.extend`
  for spread), `gsap`, `mobile-drag-drop`.
- Differential replay: post-patch storage snapshot is byte-identical to the
  baseline except the wall-clock `ts` field; refreshed the baseline.

**Gates:** `yarn test:all` green — type-check, lint, 284 unit, 6 e2e (1 journey
+ 5 review). No source refs to `jquery`/`gsap`/`mobile-drag-drop`/`#content`/
`makeSlides`/`createPageContent`.

**Not pushed:** commits are local only (no git credentials in the container).

**Next session:** push from host; run host pipeline (`make pipeline`) +
resolve `dashboard/audit.json`.

---

## 2026-08-09 | SpoonFeeder feat/004-ngn-exercise-types | 004-ngn-exercise-types

**What changed:** Implemented epic 004 — the 8 new Next Generation NCLEX
exercise types plus the underlying framework changes they needed.

- Core widening: `ResultReturnType`/`EvaluateType` widened to carry a
  fractional (0..1) score alongside the existing `boolean`/`boolean[]`
  shapes; added `Result.PARTIAL`/`Evaluate.PARTIAL`. Characterization tests
  written first to lock existing SIMPLE/CORRELATED/GAP/SELECT behavior
  before touching the shared call sites (`Slide.evaluate()`,
  `evaluateAnswer.ts`).
- New aggregate types (single slide, existing GAP/CORRELATED evaluation
  pattern reused throughout): `ema` (extended multiple response — reuses
  `ChoiceExercise.vue` unchanged, only `Result.PARTIAL` is new), `bins`
  (extended drag-and-drop, generalizes `gap`'s multi-zone `VueDraggable`
  pattern to N-capacity bins), `cloze-text`/`cloze-table` (dropdown-based
  cloze, new inline/table dropdown UI), `matrix-single`/`matrix-multi`
  (radio/checkbox grids), `bowtie` (built as a self-contained aggregate
  type rather than a linked group — real NCLEX bowtie items are one screen,
  not sequential; see DEC-004.jsonl).
- Case-study/trend cluster: implemented as a `type: cluster` special case
  in `jsonProcessor.ts` (`_expandCluster`) rather than a registered
  `SlideType`, avoiding a circular import back through `slideFactory.ts`.
  Each child is run through the normal `initSlide()` machinery and stamped
  with shared `groupId`/`groupContext`/`groupTag`/`groupIndex`/`groupTotal`
  metadata; renders via each child's own existing exercise component with a
  new shared `GroupContextBanner.vue` on top (no monolithic cluster
  component). This special-casing had a blind spot: `reviewExtractor.ts`
  and `scoreProcessor.ts` called `initSlide()` directly on cluster items
  and undercounted them — fixed with matching special cases + regression
  tests, caught by the full Cypress e2e run against `review.cy.ts`.
- Found and fixed a real bug via the e2e run (not caught by unit tests):
  five new Vue components initialized state inside `onMounted()`, but the
  template's first render happens before `onMounted` fires — crashed
  outright for `MatrixMultiExercise` (`.has()` on `undefined`). Fixed by
  initializing synchronously in `<script setup>` across all five.
- Test course (`src/courses/test/course.yml`) extended with one slide per
  new type plus a 2-item cluster; `cypress/e2e/functions.ts`'s
  `runFullJourney()` and `review.cy.ts`'s `navigateToLesson1Boundary()`
  extended via a shared `answerNgnTypes()` helper; hardcoded slide-count
  assertions updated (23→32 exercises); snapshot baseline regenerated.

**Gates:** `yarn type-check`, `yarn lint`, `yarn circular` clean; `yarn
test:unit` 363 tests / 0 failures (up from 310); `yarn test:e2e` 6/6
passing; differential replay (`test:e2e:snapshot` → `test:baseline` →
`test:diff`) 0 deviations.

**Deferred:** PRD-005 (NCLEX-RN course content) and PRD-006 (practice exam
simulation) — both were blocked on this epic's types.

**Not pushed yet this session.**

---

## 2026-11-30 | SpoonFeeder a840855 | 002-global-jquery-removal

**What changed:** Replaced the global jQuery `load()` pattern in course content with a typed `sfLoad(selector, url)` helper (`src/ts/main/dom/sfLoad.ts`, exposed on `window` by boot file `src/boot/sfLoad.ts`). Migrated nine `course.yml` files, the test-course cosmology timeline and the `html=<file>` generator in `adoc2html.ts` (not in the PRD inventory). Removed the jQuery script tag from `index.html` and deleted `lib/jquery.min.js`. Added unit tests and `cypress/e2e/sfload.cy.ts`.
**Gates:** type-check, lint, `make` clean; 371 unit tests; 7/7 Cypress e2e; `make pipeline` all SpoonFeeder checks pass. Differential replay shows one `ts` timestamp deviation, identical on `main` (stale baseline, not from this epic).
**Blocked:** none. Known pre-existing issue: `src/courses/english/english.html` (target of the nine `table0` slides) was deleted in 75981b0, so those placeholder tables render nothing. Editing those slides' `txt` changes their SaveData keys (see DEC-002).
**Next session:** PRD-007 (spaced review).

---

## 2026-11-30 | SpoonFeeder 2aaf293 | 007-spaced-review

**What changed:** Per-exercise spaced review. Fixed 6-box ladder (1/3/7/14/30/60 days), correctness-only, keyed by slide `txt` (`vocab:<term>` for vocab), stored in `srs_<course>` (Zod-validated). Updates come from review answers, the first main-course answer (first-write path of `SaveData.set`, now returning a boolean) and lazy seeding on course load; orphans pruned only after a non-empty load; duplicate keys reported via telemetry. New Due scope in `ReviewMenu` plus due-count badges on the menu button and Reviews item. Local-day helper with injectable timezone offset. The replay differ is now timestamp-stable (`scripts/replayNormalize.ts`) and the baseline was re-recorded first. ADR-027 added; review PRD updated (second `## 10` is now `10A`).
**Gates:** type-check, lint, circular clean; 463 unit tests (up from 371); 8/8 Cypress e2e incl. new `spacedreview.cy.ts`; replay snapshot differs from baseline only by the new `srs_test` key; `make pipeline` reports no SpoonFeeder issues.
**Blocked:** none. Notes: draft save/resume (`saveDraftState`) is not wired anywhere in the app, so there is no resume path to guard; Due unlocking relies on the session's highest-reached index, so the badge reads 0 in a fresh browser session until the learner advances.
**Next session:** consider persisting highest-reached beyond the session, a per-module mastery view, and NGN-type review.

---

## 2026-12-01 | SpoonFeeder (feat/008-review-state-persistence) | 008-review-state-persistence

**What changed:** The highest-reached slide index is now durable (`localStorage` `highest_reached_<course>`, Zod-validated, only increases) with a one-time reconcile on course load (legacy session value plus a floor from the restored course position), so unlocked scopes and the due badge survive new browser sessions. Review drafts are now written at session start and after every answered slide (all scopes, including Due); on course load the learner is offered Resume or Discard, stale drafts are discarded with a neutral notice, and a draft past the last slide resumes at the summary. Resumed vocab slides keep their `vocab:<term>` schedule key. Review PRD §9, §13.4 and §14.3 updated.
**Gates:** type-check, lint, circular clean; 484 unit tests; 11/11 Cypress e2e (3 new in `spacedreview.cy.ts`); replay snapshot differs from baseline only by the removed `session.highest_reached_test` key.
**Blocked:** none.
**Next session:** per-module mastery view; NGN-type review; `srs_<course>` is written as an empty store on every load (skip when unchanged).

---

## 2026-12-01 | SpoonFeeder (chore/post-vue-cleanup) | post-008 cleanup

**What changed:** `updateSchedule` no longer writes an empty `srs_<course>` store when nothing was stored and nothing was added (a store emptied by pruning is still persisted). Replay baseline re-recorded: it drops `srs_test` and the session `highest_reached_test` (the latter was left over from 008, which moved the index to `localStorage`, where Start Over clears it). `CLAUDE.md` "Adding a New Exercise Type" rewritten for the Vue conversion (no `createHtml*`/strategy registration; components map in `exerciseComponents.ts`). Verified `postRender` (MathJax/highlight.js) is still used by Vue components and `slidetype/` has no DOM access.
**Gates:** `make` clean, 486 unit tests; 11/11 Cypress e2e.
**Blocked:** none. Network was unavailable for `git pull`/push at the time of writing.
**Next session:** PRD-009 (per-module mastery view).

---

## 2026-12-01 | SpoonFeeder ef39adf | 009-mastery-view

**What changed:** Mastery view in `ReviewMenu`: each completed lesson, unit and course row shows a segmented progress bar (not started / learning / getting comfortable / mastered), a "N of M mastered" line and, when items are due, "N ready for another look". Derived on read from `srs_<course>` by the pure `masteryView.ts` (`bucketFor`, `computeScopeMastery`); `getMasteryByScope()` in `scheduleService.ts`; `MasteryBar.vue`. Learning/comfortable line is `LEARNING_MAX_BOX = 2` in `scheduleLadder.ts`. Locked scopes show no bar. Review PRD §14.5 updated. **Bug fixed along the way:** `extractPool` for the course boundary stopped after unit 0 (the boundary's `unitIndex` is 0), so the `full` key index used for seeding and orphan pruning only covered the first unit: in multi-unit courses schedule entries for later units were pruned on every course load and "Full course" reviews omitted later units. Fixed with regression tests.
**Gates:** type-check, lint, circular clean; `make` 516 unit tests, line coverage ~73%; 12/12 Cypress e2e (1 new); replay snapshot differs from baseline only by the masked `ts`; `make pipeline` clean for SpoonFeeder.
**Blocked:** none. Not clicked through by hand; the e2e covers the flow.
**Next session:** per-scope "review this lesson's due items"; NGN-type review.

---

## 2026-12-05 | SpoonFeeder 44e8758 | 009-mastery-view closeout

**What changed:** Merged `feat/009-mastery-view` to `main` and cleaned up `make` output. Tests that feed deliberately corrupt data to the storage adapters now mute `console.error` through `muteConsoleError()` in `src/ts/test/support/console.ts` (scoped to those tests, restored in `afterEach`), and `reviewResume.test.ts` stubs `q-icon` instead of warning on every render. `update-browserslist-db` refreshed `caniuse-lite` and `baseline-browser-mapping` in `yarn.lock`. TSK-009 T-960 checked off.
**Gates:** `make` exits 0 with 516 unit tests and no stderr output; `make test` (full Cypress e2e) passes; `yarn test:diff` reports 0 deviations against the baseline. Run on the lockfile branch before it merged, not re-run on `main` afterwards.
**Blocked:** none. Merges needed an explicit go-ahead because none of these branches was doc-only.
**Next session:** per-scope "review this lesson's due items"; NGN-type review.

---

## 2026-12-06 | SpoonFeeder (feat/010-imap-overlay) | 010-imap-overlay

**What changed:** `imap` now shows an ordinary image with an invisible SVG overlay of clickable regions (`map`: SVG file, inline SVG, or `shape`/`coords` area list), parsed by `imapOverlay.ts`. `ImapExercise.vue` rewritten (scaling, correct/incorrect marking, restore, Tab/Enter/Space operation, runtime error messages). Legacy id-in-image mode and `@tanem/svg-injector` removed. `test` course migrated, `template` made a working example, nine empty placeholder imap entries removed, schemas documented, e2e selectors moved to `imap-region-<id>` in lockstep. ADR-028 added.
**Gates:** `make` exit 0 (586 unit tests, no stderr); `make test` (Cypress) exit 0; replay diff 0 deviations.
**Blocked:** none.
**Next session:** PRD-011 (label exercise) is unblocked; PRD-012 (title trail) is ready.

---

## 2026-12-06 | SpoonFeeder (feat/011-label-exercise) | 011-label-exercise

**What changed:** New `label` exercise: place labels from a pool onto numbered blanks over a diagram, by drag or click. Regions are overlay ids `1..N`, `ans[k-1]` answers region `k`, `ans` is the pool, optional `distractors`. Model, factory and `LabelExercise.vue` (blanks are HTML boxes at each region's bounding box, percent-sized, never below `--sf-min-touch`); `labelOverlay.ts` validates ids, count and distractors. Included in review and spaced review (`REVIEWABLE_TYPES`, plus the two hard-coded lists in `reviewExtractor.ts`). `test` course gets a working example, `template` and the schemas document it. ADR-029 added; review.prd.md updated, including a corrected reason for the `imap` exclusion.
**Gates:** `make` exit 0 (663 unit tests, no stderr); `make test` exit 0 after updating the journey's expected totals (saved entries 32 to 33; summary 39/33/85% to 42/36/86%); replay diff 0 deviations.
**Blocked:** none.
**Next session:** PRD-012 (title trail); CTX-002 gets `label` once a real course uses it; consider `imap` in review.

---

## 2026-12-06 | SpoonFeeder (feat/012-title-slide-trail) | 012-title-slide-trail

**What changed:** Unit, lesson and module title slides now show a trail of the divisions enclosing them (`CRS`, `UNT n`, `LSN n`, with the course, unit and lesson names) above the heading. `JsonProcessor` remembers the current course, unit and lesson as each starts and attaches a display-only `trail` to the title slide; `txt` is unchanged so saved records still match, and the course title slide has no trail. `InfoExercise.vue` renders it with screen-reader-only full words and the abbreviations hidden from assistive tech; labels are translated in en-US and zh-CN, names and headings are not. A leak found by the first test (a new unit saw the previous unit and its last lesson) is fixed.
**Gates:** `make` exit 0 (683 unit tests, no stderr); `make test` exit 0 (journey asserts the trail on unit, lesson and module title slides); replay diff 0 deviations; title text and slide counts for test, docker and history match a pre-change capture.
**Blocked:** none. Eight courses (algebra1, android, aws, bash, javascript, spring, vue, word.problems) already fail to parse standalone on main; unrelated to this epic and not fixed here.
**Next session:** CTX-002 gets `label` once a real course uses it; consider `imap` in review; fix or retire the eight unparsable courses; remaining GitHub issues #117, #167, #215.

---


## 2026-12-06 | SpoonFeeder | fix-unparsable-courses

**What changed:** Eight courses that failed to parse standalone now parse and process: algebra1 (duplicate `lessons`, empty units), android (missing space after `name:`, unquoted colons, ~30,000 lines of pasted book prose moved to `android/notes.txt`), aws (`----` header, `-name:`, missing `inst:`), bash (duplicate `ccq`), javascript (unescaped quotes in double-quoted scalars, mis-indented switch/loops outline), spring (block-scalar bodies not indented), vue (lessons-less unit, `== Built-ins` stray heading, `inst` as a mapping), word.problems (null `inst`/`exercises`). `courseFileProcessor` and `JsonProcessor` now treat null or missing lessons, modules, `inst` and `exercises` as empty, since several courses are outlines. New `src/ts/test/course/allCourses.test.ts` parses and processes every `course.yml`, so this cannot regress unnoticed.
**Gates:** `make` exit 0 (708 unit tests); `make test` exit 0.
**Blocked:** none. Content in these courses is mostly outline or placeholder; the fixes make them load, they do not complete them. `asp.net-core` has no `course.yml`.
**Next session:** CTX-002 gets `label` once a real course uses it; consider `imap` in review; remaining GitHub issues #117, #167, #215.

---

## 2026-12-06 | SpoonFeeder | issues #117 and #167

**What changed:** #117: the S link on a Progress row opens a section summary (course/unit/lesson/module heading, an evaluation of that section's answered questions, DELETE and RESTART with a confirmation step; both enabled only for completed sections). DELETE removes just that section's saved answers; RESTART removes it and every later section's and reloads (ADR-030). `JsonProcessor` now records each division's slide range, `SummaryLine` carries its path, and `getQuizState` ends the course when the last slide was the last answer. The Progress overlay had never rendered its table because `DropList` bound `v-model` where `OverlayTable` takes `showOverlay`; fixed. #167: the course list moved out of `CourseSelector.vue` into `CourseList.vue`, which reads the listing once instead of on every update.
**Gates:** see commit message.
**Blocked:** none.
**Next session:** #215 (other platforms) is research needing a shared-screen demo; CTX-002 gets `label` once a real course uses it; consider `imap` in review.

---

## 2026-12-06 | SpoonFeeder | issue #215 (Linux desktop app)

**What changed:** Added Quasar's Electron mode (`quasar mode add electron`: `src-electron/`, `electron` and `@electron/packager` dev dependencies) and `yarn electron:build` (`quasar build -m electron -T linux`), which writes `dist/electron/Packaged/spoonfeeder-linux-x64/` (about 570 MB unpacked). The main process serves the built files from an `app://` origin instead of `loadFile`: the app fetches course files by absolute path (`/courses/test/course.yml`), which `file://` resolves against the filesystem root, so the course never loaded in the first build. The handler refuses paths outside the app directory. Checked by launching the packaged app under Xvfb and driving it over the DevTools protocol: the course loads, six slides advance (including the injected HTML table), and a relaunch with the same profile resumes at the same slide.
**Blocked:** Android needs the SDK (`ANDROID_HOME` points at a missing directory). Windows, macOS and iOS were not built here; iOS and macOS need a Mac. No installer (AppImage/deb) is produced: the packager bundler gives a plain folder. Not checked by hand on a real display.
**Next session:** Android SDK and APK; decide on `electron-builder` if an installable package is wanted.

---
## 2026-12-06 | SpoonFeeder | issue #215 (Android debug APK)

**What changed:** No source change. The Android SDK lives on the external drive at `/home/kev/library0/temp0/opt/android-sdk` (command-line tools, platform-tools, `platforms;android-35`, `build-tools;35.0.0`) and the Gradle cache at `/home/kev/library0/temp0/opt/gradle`, because the internal drive is nearly full. `~/.bashrc` exports `ANDROID_HOME`, `ANDROID_SDK_ROOT`, `GRADLE_USER_HOME` and the `PATH` entries for them. `yarn android:build` first failed with "Please globally install ./gradlew": `src-capacitor/android/` (gitignored) held only leftover build output and no Gradle wrapper, so it was moved aside and regenerated with `npx cap add android` inside `src-capacitor`. After that the build succeeds (about 3.5 minutes cold) and writes `dist/capacitor/android/apk/debug/app-debug.apk` (15 MB, application id `com.spoonfeeder.app`, all 23 course folders and `index.html` bundled in `assets/public`).
**Blocked:** The APK was inspected with `apkanalyzer` but not installed or run: there is no device or emulator here. The build needs the external drive mounted. Windows, macOS and iOS are not built; iOS and macOS need a Mac. No signed release build or Play Store packaging.
**Next session:** Install with `yarn android:deploy` on a phone (USB debugging) and check it by hand; decide on `electron-builder` for a Linux installer.

---
## 2026-12-06 | SpoonFeeder | issue #215 (Android emulator check, status-bar fix)

**What changed:** Corrects the previous entry: the APK has now been run. The emulator package and the `system-images;android-35;google_apis;x86_64` image are installed in the external-drive SDK, and an AVD `sf_pixel` (Pixel 6) lives in `/home/kev/library0/temp0/opt/avd` (needs `ANDROID_AVD_HOME` set to that path). The debug APK installed on the headless emulator, started, loaded the test course and advanced to the unit title slide with its CRS trail. On Android 15 the app drew edge-to-edge, so the toolbar icons sat under the system status bar. `src-capacitor/capacitor.config.json` now sets `android.adjustMarginsForEdgeToEdge` to `force`, which moves the web view clear of the system bars; verified by screenshot after a rebuild.
**Blocked:** Still not tried on a physical phone. With the margins forced, the status and navigation bars show on a light background with light icons, so the clock is hard to read; not changed. Windows, macOS, iOS and a Linux installer are not built.
**Next session:** Decide the status-bar colour (theme the bars to match the dark UI); try on a phone with `yarn android:deploy`.

---

## 2026-12-07 | SpoonFeeder | 013-info-stage (PRD, TSK, ADR-031)

**What changed:** Docs only. Wrote PRD-013, TSK-013, `DEC-013.jsonl` and ADR-031 for the info stage: a persistent canvas scene behind consecutive info slides, with one engine in the app and one stage module per course. It follows five throwaway prototypes (Big History timeline and cosmological era, Docker, Bash, JavaScript) built as standalone pages from the courses' own slide text; the owner accepted the Big History timeline as the right kind of animation, with the constraints that info slides never auto-advance and have no beats. No application code was changed.
**Blocked:** PRD-013 has four open questions (module language, YAML shape, behaviour across a non-stage slide, first-view animation); TSK-013 T-001 resolves them with the owner before implementation. The prototype source lives only in the published pages and in the session scratch directory, which may be cleared (T-006 copies it into the tree).
**Next session:** Resolve T-001, then implement TSK-013 on `feat/013-info-stage`, starting with the engine and the `history` timeline stage.

---

## 2026-12-07 | SpoonFeeder | 014-narration (umbrella PRD, TSK, DEC; stub PRDs 015-018)

**What changed:** Docs only. Added epic 014 (a spoken layer and a `course_type` enumeration `ADULT | CHILD | LANGUAGE`, default `ADULT`) with PRD, TSK and DEC, and four mode epics: 015 child words (mode 1), 016 language (mode 2), 017 audio-only (mode 3), 018 read-aloud (mode 4). Modes 1 and 2 are new course types, not adaptations of the adult courses; mode 3 must work with all three types; mode 4 narrates existing adult courses. Speech is on-device first behind a replaceable backend, because pre-generated audio would be binary files. No application code was changed.
**Blocked:** The owner's note that language courses skip the listening and speaking modules and convert reading and writing is recorded as an open question in PRD-016 and PRD-017. Whether the Android WebView and the Linux Electron build expose any voices is unchecked (TSK-014 T-005, T-006).
**Next session:** Develop PRD-018 (mode 4): resolve its open questions, write its design and TSK.

---

## 2026-12-07 | SpoonFeeder | 014-narration (access enumeration, deaf mode)

**What changed:** Docs only. Added the `ACCESS` learner setting (`STANDARD | AUDIO | VISUAL | TACTILE`) to PRD-014, TSK-014 and DEC-014, with labels naming the channel the learner uses. Added stub PRD-019 (mode 5, visual-only for deaf learners). Corrected the language-course handling: for `VISUAL` listening and speaking are skipped and reading and writing stay; for `AUDIO` reading and writing are converted. `TACTILE` (deafblind) is a conformance target (semantic text, ARIA, keyboard) with no mode of its own.
**Blocked:** `TACTILE` cannot be verified without a braille display or a deafblind tester. Platform voice availability (T-005, T-006) is still unchecked.
**Next session:** Develop PRD-018 (mode 4): resolve its open questions, write its design and TSK.

---

## 2026-12-07 | SpoonFeeder | 014-narration (ADR-032 audio delivery)

**What changed:** Docs only. Added ADR-032: generated audio is accepted and delivered as voice packs, one per course per voice, separate from course files, each a text manifest plus hash-named per-segment clips built from course text and not committed. A rule over course type, `access` and an audio preference (default off) says who needs audio: `CHILD`, `LANGUAGE` and `AUDIO` always, `ADULT` at `STANDARD` only with audio on, `VISUAL` and `TACTILE` never. `CHILD` and `LANGUAGE` builds ship the default pack; `ADULT` builds download on demand. Updated PRD-014, TSK-014, DEC-014 and PRD-018.
**Blocked:** Audio format support on the Android WebView and Electron, voice licences, pack hosting, and whether a deaf or deafblind child has any course are open.
**Next session:** Develop PRD-018 (mode 4): resolve its open questions, write its design and TSK.

---

## 2026-12-07 | SpoonFeeder | 014-narration (READING type, read-along)

**What changed:** Docs only. Added the `READING` course type (children learning to read) and stub PRD-020. Defined **read-along** (user-facing) or **synchronized highlighting** (technical): levels `OFF | SENTENCE | WORD | SYLLABLE`, word timings in the voice pack manifest (ADR-032 amended), with PRD-014, TSK-014, DEC-014, PRD-015, PRD-016 and PRD-018 updated. Adults with limited literacy are covered by the audio-on and read-along preferences, with no new mode.
**Blocked:** Open: whether word times come from the voice engine or forced alignment, whether the CSS Custom Highlight API works in the Android WebView and Electron, and how deaf children are served by a reading course.
**Next session:** Develop PRD-018 (mode 4): resolve its open questions, write its design and TSK.

---

## 2026-12-07 | SpoonFeeder | 013-info-stage (responsive layout)

**What changed:** Docs only. PRD-013 and TSK-013 now specify responsive stages: no fixed virtual frame, the module receives the real canvas size, orientation and a minimum text size and frames the scene itself; text has a pixel floor; rotation is a re-layout that keeps scalars; a module declares a supported aspect range and outside it only the text card shows; portrait stacks stage over card with a height cap and short landscape sits side by side. The smoke test gains a viewport matrix with text-size and overlap checks, and Cypress gains phone-viewport checks. `DEC-013.jsonl` records the decision.
**Blocked:** The minimum text size, portrait height cap and side-by-side breakpoint are unset until tried on a real device (T-275). None of the prototypes has been seen on a phone.
**Next session:** Resolve the narration epic's PRD-018 questions, or begin TSK-013 implementation when asked.

---

## 2026-12-07 | SpoonFeeder | 013-info-stage (CTX-002 animation section)

**What changed:** Docs only. CTX-002 gains an "Animation: substantial versus superficial" section: the thesis, why the Big History timeline worked (progressive elaboration of one recurring visual, made continuous), four review tests (removal, meaning, continuity, content dependence), and the constraints from Axis 1 and long study sessions. PRD-013's reference to CTX-002 and TSK-013 T-510 now point to it.
**Blocked:** The Mayer coherence-principle claim is cited from memory and marked for verification.
**Next session:** Resolve the narration epic's PRD-018 questions, or begin TSK-013 implementation when asked.

---

## 2026-12-07 | SpoonFeeder | 013-info-stage, 014-narration (quiz decisions recorded)

**What changed:** Docs only. Recorded the owner's answers to a 28-issue quiz. Narration: audio starts by itself on info slides when on, questions are read with options, a wrong answer reads its explanation (stoppable), code and math are announced and spoken forms use inline markers, learners control voice and speed, settings are learner-level with course overrides and `access` never overridable, field `course_type`, language modules get a required `skill`, skipped modules leave progress totals, packs are static files beside the web app, formats and voices are chosen by testing and licence check in the order Web, Android, Linux Electron, word times from the engine or alignment, prose words wrapped where the highlight API is missing, and audio-only mode ships only when every exercise type has an audio form. Known gaps recorded: non-braille deafblind children and pre-literate deaf children. Stage: ADR-031 confirmed, T-007 checked, responsive values start from defaults, narration is independent of the stage. CTX-002's Mayer sentence is verified and the flag removed. Added CTX-005, a stage suitability rating of every course (about one in five suit a stage; `nclex-rn` and `vue` do not).
**Blocked:** Pending separate non-doc commits: adding `tsconfig.typecheck.tsbuildinfo` to `.gitignore` and copying the prototype sources into the repository, both outside the doc-only merge authorization. The owner has not yet reviewed the Docker, Bash and JavaScript prototypes. Platform voice, highlight API, audio format and voice licence checks are unrun.
**Next session:** Write TSK-018 for read-aloud and begin its implementation when asked.

---

## 2026-12-07 | SpoonFeeder | 018-narration-read-aloud (TSK-018)

**What changed:** Docs only. Wrote TSK-018 for read-aloud: setup and platform checks (Web, Android, Linux Electron), the shared layer from TSK-014 referenced by task ID, slide behaviour (start on appearance, stem and options read, wrong-answer explanation stoppable, `AUDIO` verdict and prompt), presentation, tests with a fake speech backend, docs and validation. Created an empty `DEC-018.jsonl`. TSK-014 and PRD-018 now point to it.
**Blocked:** TSK-018 T-005 needs a decision on whether review prompts are narrated. The platform, format, highlight and voice-licence checks are unrun. No application code exists yet.
**Next session:** Implement TSK-018 on `feat/018-narration-read-aloud` when asked.

---

## 2026-12-07 | SpoonFeeder | 014-narration (all outstanding requirements written)

**What changed:** Docs only. Wrote full PRDs, task lists and decision logs for 015 (CHILD: existing `mc` with `svg=` options and a spoken, undisplayed `txt`, info slides as one full-screen picture, hold-to-exit), 016 (LANGUAGE: Spanish speakers learning English, instruction language as a learner setting with `txt` and `native`, required module `skill`, speaking deferred), 017 (audio-only for every course, screen reader and app narrator both offered, required spoken forms, build fails for non-conforming courses, ships only when every exercise type has an audio form), 019 (visual-only, sign-language support a known gap) and 020 (READING: `mc`, `bool`, `gap`, word-level read-along by default). Added stub PRD-021 for a speech critique service. Review prompts are narrated like lesson exercises (TSK-018 T-005). PRD-014 records the every-course audio requirement, best-effort user testing, and the third known gap.
**Blocked:** The audio-only requirement makes the retrofit of every existing course part of PRD-017, and the audio-only form of each exercise type is a proposal awaiting confirmation. The owner has not reviewed the Docker, Bash and JavaScript prototypes. Platform, format, highlight and voice-licence checks are unrun.
**Next session:** Begin implementation when asked, starting with TSK-018 on `feat/018-narration-read-aloud`.

---

## 2026-12-07 | SpoonFeeder | 018-narration-read-aloud (first slice)

**What changed:** Added `src/ts/main/narration/` (types, settings with course overrides that never touch `access`, segment extraction with `data-say` markers, spoken form per exercise type, narrator state machine, Web Speech backend, the ADR-032 audio-needed rule, `course_type` validation), `useNarration`, `NarrationControl`, and wiring in `IndexPage` and `ReviewSession`. `course_type` is in the schema and template. CTX-004 written. 29 new unit and component tests; `make` passes with no stderr.
**Blocked:** Platform voice checks (Web, Android, Electron), the highlight API check, audio format and voice licences are unrun; they need devices. Voice packs, word timings, the read-along highlighter and course-level overrides are not built. `make pipeline` needs the host.
**Next session:** Finish TSK-018 T-040 and T-220, then the platform checks.

---

## 2026-12-07 | SpoonFeeder | 022-course-validation

**What changed:** Docs only. New epic 022: one validator with a rule registry and per-rule fail or report mode, starting with parse, structure, slide type, required fields, duplicate `txt`, answers in options, assets and course type. Other epics (013 to 017, 020) add their rules to it. Written after PRD-017 and CTX-004 were updated so that spoken forms reach both screen readers and the app narrator.
**Blocked:** Four open questions in the PRD (baseline file, template schema, load-time use, unreferenced files).
**Next session:** Resolve the open questions, then implement on `feat/022-course-validation`.

---

## 2026-12-08 | SpoonFeeder | 022-course-validation (implemented)

**What changed:** Validator in `src/ts/main/course/validate/` with eight rules, `yarn validate:courses`, the all-courses test now validating, a template-schema agreement test (`numans` added to the schema), CTX-006, and a fix for a missing `history` embed. Branch `feat/022-course-validation` is stacked on `feat/018-narration-read-aloud`.
**Blocked:** Remaining findings are in stub courses (no name, placeholder slides), `bash` (info slides without text), `algebra1` and duplicate texts in `algebra1`, `aws`, `aws-review`, `bash`, `word.problems`; they need content decisions. JSON report not written.
**Next session:** Decide on the content fixes.

---

## 2026-12-08 | SpoonFeeder | 013-info-stage (implemented for history)

**What changed:** Stage engine, helpers and loader in `src/ts/main/stage/`, `StagePlayer.vue`, `timeline` and `cosmological` modules for `history` with 13 slides referencing them, a `stage` validation rule, unit, component and smoke tests, and `cypress/e2e/stage.cy.ts`. Branch `feat/013-info-stage` is stacked on 017, 022 and 018. Fixed: `cypress/e2e/narration.cy.ts` had been left out of git because `cypress/*` is ignored.
**Blocked:** Owner review of both scenes (only the timeline prototype was approved, and the port changes its layout). Real phone, Android and Electron checks. Portrait and short-landscape layouts. The authoring guide (CTX-003) and template example are not written.
**Next session:** Owner review, then CTX-003.

---

## 2026-12-08 | SpoonFeeder | 014 to 020 (access rules and course-type checks)

**What changed:** The narrator now follows ADR-032: never audio for `VISUAL` or `TACTILE`, always for `AUDIO` and for `CHILD`, `LANGUAGE` and `READING` courses. Answer chimes are muted for `VISUAL` and `TACTILE`. Validator rules `child-types`, `child-pictures`, `reading-types` and `skill`.
**Blocked:** The mode interfaces themselves (015, 016, 017, 020) are not built; there is no CHILD, LANGUAGE or READING course to build them against, and voice packs do not exist.
**Next session:** Author a first course of one of the new types, or build voice packs.

---

## 2026-12-08 | SpoonFeeder aaaadc7 | 023-voice-packs

**What changed:** Narration plays Qwen3-TTS voice packs; the `history` pack was generated (97 clips, 342 s, 2.5 MB).
**Blocked:** Nothing.
**Next session:** Owner listens (T-920); then decide on merging `feat/023-voice-packs`.

---

## 2026-12-09 | SpoonFeeder | 023-voice-packs

**What changed:** Start silence setting; read aloud on and word read-along by default, with word timings (`voice/align.py`) and answer highlighting; top-of-screen scoreboard; gap-fill layout; tables on choice slides; timeline overview labels; autoplay handling.
**Blocked:** Nothing.
**Next session:** Owner to decide whether instruction questions count towards the score.

---

## 2026-12-09 | SpoonFeeder | 023-voice-packs

**What changed:** Read-along on unit, lesson and module titles; adjustable highlight timing (default 0.15 s ahead) with a Sync test in narration settings; word clock read every screen refresh; readable narration and review dialogs.
**Blocked:** Nothing.
**Next session:** Check the Sync panel and the end-of-lesson and resume review prompts on screen.

---

## 2026-12-09 | SpoonFeeder | 023-voice-packs

**What changed:** The first history lesson, which was named "lesson 1", is now "Foundations"; its title clip is generated and the word timings refreshed. The Sync panel, resume prompt and end-of-lesson prompt were checked on screen.
**Blocked:** Nothing.
**Next session:** Owner listens (T-920).

---

## 2026-12-09 | SpoonFeeder | 023-voice-packs

**What changed:** The owner listened to the history course and accepted the narration (T-920). The voice-pack epic is complete.
**Blocked:** Nothing.
**Next session:** None for this epic.

---

## 2026-12-14 | SpoonFeeder ff31eec | cypress-16-cleanup

**What changed:** Removed the `allowCypressEnv` option that Cypress 16 rejects. `test:baseline` and `test:diff` now run the snapshot spec themselves instead of reading an earlier run's file; baseline re-recorded for the `vue-router:scroll` session key. `make`, `yarn test:e2e` and `yarn test:diff` passed.
**Blocked:** Nothing.
**Next session:** Merge `fix/cypress-16-cleanup`.

---

## 2026-12-14 | SpoonFeeder 5a0d847 | 024-test-coverage

**What changed:** Wrote the PRD and task list for test coverage: measure all source files, test the ten untested exercise components and course resume, and enforce coverage floors.
**Blocked:** Nothing.
**Next session:** Implement TSK-024.

---

## 2026-12-14 | SpoonFeeder 112db22 | 024-test-coverage

**What changed:** Added unit tests for the ten exercise components and `slideDispatcher`, and a reload e2e spec. Coverage now counts all of `src/` (78.5% lines, 69% branches) with floors of 76/67. Fixed `sort` marking duplicate items wrong and empty answers being lost on reload. Separately, moved the ACIS container to Node 22 (acis 5cbf25c on `fix/container-node-22`), which had recorded 0% coverage.
**Blocked:** T-930: `make pipeline` exits 1 at CodeGraph sync. The host CodeGraph 0.7.3 cannot open the database. SpoonFeeder's audit, rebuilt by hand, has no quality failures.
**Next session:** Fix host CodeGraph, rerun the pipeline, tick T-930, merge both branches.

---

## 2026-12-14 | SpoonFeeder a7fac96 | 024-test-coverage

**What changed:** Upgraded the host's global CodeGraph from 0.7.3 to 1.6.2, matching the ACIS container. CodeGraph sync and `make pipeline` now pass, so T-930 is ticked and the epic is Complete.
**Blocked:** Nothing for SpoonFeeder. The audit shows a `pip-audit` failure in `acis` (bracex, filelock, wcmatch).
**Next session:** Merge `feat/024-test-coverage` and acis `fix/container-node-22`.

---

## 2026-12-14 | SpoonFeeder 439885f | 025-cdl-courses

**What changed:** Wrote the PRD, task list and ADR-034 for CDL courses: one per state, composed from shared material, with a Washington pilot.
**Blocked:** Reuse rights for the manuals' images and wording are not established (T-002).
**Next session:** Confirm the pilot state and reuse rights, then implement TSK-025.

---

## 2026-12-14 | SpoonFeeder 32be2c0 | 025-cdl-courses

**What changed:** Added source rules (facts only; own wording and drawings), a fact model (ADR-035) and the Washington pilot confirmation to epic 025.
**Blocked:** Nothing.
**Next session:** Implement TSK-025.

---

## 2026-12-14 | SpoonFeeder ab0f221 | 025-cdl-courses

**What changed:** Built CDL course composition from shared questions and state facts, the Washington course (air brakes and licensing), California's facts, two drawings, a validator rule for image macros and a browser test. `make cdl`, `make cdl-facts` and `make cdl-copycheck` are new. Pipeline passed.
**Blocked:** T-037: a person has to read the content for close paraphrase of a manual.
**Next session:** Do T-037, then merge `feat/025-cdl-courses`.

---

## 2026-12-14 | SpoonFeeder 95f5a0b | 025-cdl-courses

**What changed:** Did T-037 (author's check, accepted by the owner), reworded content close to the Washington manual, fixed two faults in the renewal questions and marked the epic complete. The pipeline was not run on this branch.
**Blocked:** Nothing.
**Next session:** Merge `feat/025-paraphrase-review`.

---

## 2026-12-14 | SpoonFeeder 4bd5586 | 026-unit-selection, 027-cdl-washington

**What changed:** Wrote the unit selection epic (ADR-036, ADR-037) and the Washington course epic.
**Blocked:** Nothing.
**Next session:** Implement 026, starting with save data fixtures from the current build.

---

## 2026-12-14 | SpoonFeeder 65bce6f | 026-unit-selection

**What changed:** Units can be studied in any order. The position is stored apart from the unchanged saved answers. Fixed the trap on repeated or empty slide text. `make`, e2e specs and the pipeline passed.
**Blocked:** Nothing.
**Next session:** Try narration and an info stage after a jump, merge `feat/026-unit-selection`, then epic 027.

---

## 2026-12-14 | SpoonFeeder docs | 028-course-builds

**What changed:** Wrote the epic for distributing each course as its own web and Android app, and ADR-038.
**Blocked:** Nothing.
**Next session:** Owner confirms `history` and `cdl.wa` as the first courses, their names and app IDs.

---

## 2026-12-14 | SpoonFeeder 36ebc77 | 029-cdl-pedagogy

**What changed:** The CDL course teaches each fact before asking it and explains every answer. Yes/no, fill-in and ordering slides keep explanations; the last two shuffle when shuffling is on. `make`, e2e specs and the pipeline passed.
**Blocked:** Nothing.
**Next session:** Someone who knows trucks reads the reasons given in the explanations; merge `feat/029-cdl-pedagogy`; then epic 027.

---

## 2026-12-15 | spoonfeeder/SpoonFeeder d7e6f2b | COURSE environment variable

**What changed:** `COURSE=<name>` picks the starting course again. The app-vite 3 upgrade (7ca0231) left `quasar.config.js` using `rawDefine`, which is ignored; it now uses `defineEnv`. Checked in a `quasar dev` server and a `quasar build` with `COURSE=cdl.wa`.
**Blocked:** Nothing.
**Next session:** Merge `fix/course-env-var`. Epic 028 (course builds) depends on it.

---
