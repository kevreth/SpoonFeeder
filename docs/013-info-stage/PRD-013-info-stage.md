---
title: "PRD-013: Info Stage — A Persistent Animated Scene Behind Consecutive Info Slides"
repo: "spoonfeeder/SpoonFeeder"
created: "2026-12-07"
status: "Active"
priority: "2 — optional presentation layer; first delivered for the Big History course"
---

## Problem

Info slides are an AsciiDoc card, and each one is destroyed and recreated when the learner continues (`IndexPage.vue` keys the exercise component on `currentSlide.txt`). A run of info slides therefore reads as a stack of unrelated pages joined by hard cuts. For some material this loses the point. In Big History the subject *is* a picture: a time axis on which four eras become thinner and thinner toward the present. A table (the current `html=big.history.timeline` embed) states the fact, but it cannot show it.

Adding transitions or effects around the card does not help. Prototypes (see References) showed that the useful change is different in kind: the slides should be moments in one continuous scene, where the visual is the subject and each slide moves it to its next state. The camera zooms; markers glide; units, eras and labels appear because the scene reached them, not because a caption said so.

Learners study for long sessions, so the layer must add no effort. It must not require extra clicks, must not advance by itself, and must not hide anything the text says.

## Scope

**In scope:**
- A **stage**: a canvas scene shown above the info card, which stays mounted across consecutive info slides that name the same stage, and animates between per-slide target states.
- A **stage engine** in the application: eased and linear scalars stepping toward targets, optional enter choreography with cancellable timers, reduced-motion snapping, idle detection, and drawing helpers. Written once, unit-tested.
- **Code only.** A stage is plain-text source that draws everything at runtime. It uses no binary assets: no images, sprites, video, audio, GIF or Lottie files, bundled fonts, or compiled blobs. It uses no third-party animation library.
- A **stage module** per course, authored in the course folder, that supplies the scene: its virtual size, its scalars, its named states, and its draw function.
- Course schema additions: a `stages` map in `course.yml`, and an optional `stage` field on info slides naming a stage and a state.
- A `StagePlayer.vue` component integrated into `IndexPage.vue` outside the keyed exercise component.
- Delivering the first two stage modules for the `history` course (the timeline of the four eras, and the cosmological era), ported from the prototypes.
- A smoke test, run by the unit suite, that loads every stage module and draws every state against a fake canvas context.
- An authoring guide (CTX) and updates to the course template and schema documentation.

**Out of scope:**
- Auto-play, auto-advance, timed sequences the learner must wait for, or beats within a slide. A slide is one learner action; the stage only changes its state in response.
- Backward navigation. The app has none today (the last save entry is the cursor). Target states are absolute per slide, so stages will work with it when it exists, but this epic does not add it.
- Stages on exercises (`bool`, `mc`, `sort`, `gap`, and so on) or in reviews. Using the stage as an answer surface is a separate, later question.
- Stage modules for any course other than `history`. The Docker, Bash and JavaScript prototypes are evidence the engine generalises; their courses are separate work.
- Narration, audio, or text-to-speech.
- Binary or opaque assets of any kind in a stage (raster or video media, sprite sheets, animation-runtime files, font files, WebAssembly). Everything a stage shows is drawn by its code.
- A visual editor or authoring tool for stages. Authors write a module in TypeScript.
- Changing how `html=` embeds work. Existing embeds keep working and are not migrated.

## Design

### The stage module contract

A stage module is a TypeScript module in the course folder, imported at build time by the course-content plugin (see Course content delivery). It exports one default object:

```ts
interface StageModule {
  aspect: { min: number; max: number };   // supported width / height range; outside it the stage is hidden
  def: Record<string, number>;            // every animatable scalar and its resting value
  rate?: Record<string, number>;          // per-scalar easing rate (default 2.4 per second)
  lin?: Record<string, number>;           // scalars that move linearly, in units per second (e.g. typed characters)
  states: Record<string, StageState>;     // named states, referenced from slides
  draw(c: CanvasRenderingContext2D, k: Record<string, number>, state: string, t: number, view: StageView): void;
}
interface StageView {
  w: number; h: number;                   // real canvas size in CSS pixels
  orientation: 'portrait' | 'landscape';  // w < h is portrait
  minText: number;                        // smallest legible text size in CSS pixels
}
interface StageState {
  targets: Record<string, number>;        // scalar targets; omitted scalars return to `def`
  enter?(api: { cur; tgt; later(ms, fn) }): void;   // optional per-slide choreography
}
```

`draw` is a pure function of the current scalar values and the view; it reads no globals and owns no animation. Everything that moves is a scalar, so the engine can snap, pause, skip and test it. `enter` is the only place timers are scheduled, through `later`, which the engine cancels when the slide changes.

### The engine

The engine is framework-agnostic TypeScript in `src/ts/main/stage/`, with no Vue and no DOM beyond the canvas context handed to it.

- **Stepping.** Each frame, every scalar moves toward its target: exponentially at its `rate`, or linearly at its `lin` speed. The camera in the prototypes is two ordinary scalars in an inverse-hyperbolic-sine space, so a zoom across five orders of magnitude eases smoothly without a special case.
- **Idle.** The loop runs only while some scalar is moving or a timer is pending, then stops and does a final draw.
- **Reduced motion.** When `prefers-reduced-motion: reduce` is set, scalars snap to their targets and `later` callbacks run immediately.
- **Cancellation.** Changing slide cancels pending timers; unmounting cancels the frame loop.
- **Helpers.** Text, rounded rectangle (with a fallback for engines lacking `roundRect`), line, arrow and dot, shared by stage modules.

### Course YAML

```yaml
stages:
  timeline: stage.timeline.ts
  cosmological: stage.cosmological.ts

units:
  - name: Introduction to Big History
    ...
              - type: info
                stage: timeline/units-of-time-ga      # <stage id>/<state name>
                txt: |
                  Abbreviations indicate large units of time ...
```

`stage` is optional and only meaningful on `info` slides. Its absence leaves a slide exactly as it renders today. `txt` stays the save key and is unchanged by this epic. The `stage` field is display-only, like the trail in PRD-012.

### Where the stage sits and how long it lives

`StagePlayer.vue` is rendered by `IndexPage.vue` outside the `:key="currentSlide.txt"` exercise component, directly above it. It stays mounted while consecutive slides name the same stage id, and the engine's scalar values carry over, so the next slide's state is reached by animation from where the previous one left the scene. It unmounts when a slide has no `stage` or names a different stage id, but the last scalar values for that stage id are kept for the rest of the lesson, so when a later slide names it again (after a question, for example) the scene resumes from where it was left. The first time a stage is shown, its opening state animates in from the resting values.

On reload into an unanswered slide (the `restored` path), the stage draws the slide's state immediately, with no tween and no enter choreography, so the learner is not made to watch an introduction they have already seen.

### Learner experience

The learner clicks Continue once per slide, as today. The `ContinueButton` is never disabled or delayed by the stage. A slide's enter choreography (for example, era bands appearing one after another) runs on its own timers while the learner reads; clicking Continue during it simply moves on and cancels it. Nothing waits, and nothing advances without a click.

### Three dimensions

Few subjects benefit from 3D. The likely candidates are the cosmological and solar-system scales in Big History and, if a course covers them, vectors and solids in mathematics. Process and diagram courses (Docker, Bash, JavaScript, Kafka, Kubernetes) do not. 3D is not part of the first delivery, and the design leaves room for it:

- The camera for a 3D scene is more scalars (yaw, pitch, distance), eased by the same engine, so no new animation concept is needed.
- The first step is a projection helper (perspective and rotation) in the drawing helpers, drawing wireframes, points, orbits and simple solids on the existing canvas 2D context.
- WebGL is under investigation (see WebGL investigation). It would give lit surfaces and large point counts, but it needs a different fake context for testing, costs more on mobile, and any library for it conflicts with the code-only rule above. Raw WebGL with shaders as text source does not.

### Code only, no binary assets

A stage is text: the engine and every stage module are source files that diff and review like any other code in the repository. Everything on screen is drawn at runtime by canvas calls, so shapes, lines, labels and glyphs come from code, with fonts taken from the system or the app's existing stylesheet. A stage may not import an image, video, audio, font, `.wasm` or animation-runtime file, and the engine takes no animation or rendering dependency. The unit suite enforces the import half (see Testing).

### Accessibility and content rule

Narration and read-along (PRD-014) are independent of the stage: speech starts when the slide appears and never waits for the scene.

The canvas is `aria-hidden`. The slide's text card remains the complete statement of the content. A stage may add labels, but a learner who never looks at it must lose no information. This rule is checked in review of each stage module; it is not machine-enforced.

### Responsive layout

A stage has no fixed frame. A single virtual size scaled to the container turns a wide scene into a thin strip on a phone in portrait, with labels a few pixels tall, so the module is given the real canvas size and frames the scene itself.

- **The module lays out for the view.** `draw` receives `view` (size, orientation, minimum text size) and chooses a layout for it. A timeline can run vertically in portrait; a layer diagram can stack. Scalars describe the scene (camera, progress, positions in scene units), not pixels, so a layout change moves nothing in the animation.
- **Text has a floor.** Text is sized in CSS pixels and the text helper clamps to `view.minText`. A label that cannot fit at that size is dropped or moved by the module, never shrunk below it.
- **Resize and rotation are a re-layout only.** Scalars, timers and the current state are kept; nothing restarts or replays its enter choreography.
- **A module declares the aspect ratios it supports** (`aspect`). Outside that range the engine does not mount the stage and the slide shows only its text card, which is always a complete statement of the content. A stage that has only a landscape layout can ship on that basis and be extended later.
- **Page layout depends on orientation.** In portrait the stage sits above the info card, with its height capped so the Continue button stays on screen without scrolling. On a landscape screen of short height the stage and card sit side by side. Mounting the stage causes no layout shift.
- **Values to settle in implementation:** the minimum text size, the portrait height cap, and the breakpoint for the side-by-side layout. They start at 12 px, about 40% of the viewport height, and below about 500 px tall in landscape, and are tuned on a real device.

### Course content delivery

`quasar.config.cjs` has a custom plugin that injects course content by the `COURSE` environment variable. Stage modules are imported by that same mechanism, as dynamic imports of files named in the selected course's `stages` map, so a build for one course bundles only that course's stage modules. This works offline and in the Capacitor and Electron builds, which bundle course folders. Stage modules are trusted authored content, as `html=` embeds with scripts already are.

## Success Criteria

- A `history` course info slide that names a stage shows the animated scene above its card, and the scene persists across consecutive slides with the same stage id without remounting or flashing.
- Every state of every stage module draws without error against the fake context, and the smoke test fails the build if one throws.
- A course with no `stages` renders byte-for-byte as before, and `yarn test:diff` shows no deviations.
- Info slides remain one click each, with no auto-advance, and the Continue button is never delayed or disabled by the stage.
- With `prefers-reduced-motion: reduce`, stages show each slide's final state with no movement.
- Every stage state is legible in each viewport its module supports: no text below the minimum size and no overlapping labels at 360×640, 640×360, 768×1024 and 1280×800 (where within the module's `aspect` range), and rotating the device never restarts the scene.
- Outside a module's `aspect` range the stage is not shown and the text card alone is complete; the Continue button is visible without scrolling in portrait.
- Reloading into a stage slide shows its state immediately.
- Every stage module and the engine are text source with no binary asset imports and no new animation dependency, and a unit test fails the build if one appears.
- Save data is unchanged: `txt` keys are untouched and no migration is needed.
- `make` and `make test` pass, with coverage thresholds met and no stderr output.

## Testing

Surfaces that need coverage, with no specific cases:

- **Engine (unit):** exponential and linear stepping, convergence and snapping, idle stop and restart, timer cancellation on slide change, reduced-motion behaviour, and behaviour after unmount.
- **Schema and loading (unit):** the `stages` map and `stage` field parse; unknown stage ids, unknown state names and missing files fail with clear, located errors; slides without `stage` are unchanged.
- **Stage modules (smoke):** every state of every stage module draws against a fake context at its target values and at intermediate values, across the viewport matrix (portrait and landscape phone, tablet, laptop), checking minimum text size and label overlap through `measureText`.
- **Responsive layout (e2e):** Cypress at phone portrait, phone landscape and desktop viewports; the stage hidden outside a module's `aspect` range; Continue visible without scrolling in portrait.
- **`StagePlayer` (component):** mount and unmount, persistence across same-stage slides, unmount on a slide without a stage, the restored path, canvas sizing on resize, and `aria-hidden`.
- **Integration (e2e):** the `history` journey completes with stages present; Continue stays one click per slide; selectors are kept in lockstep per ADR-022; the `test` course journey is unchanged.
- **Code-only rule (unit):** a test scans every stage module and the engine for imports of non-code files (images, media, fonts, `.wasm`) and fails on any; `package.json` gains no animation or rendering dependency.
- **Regression:** replay diff shows no deviations (nothing saved is orphaned).
- **Manual:** the `history` course on a laptop and on a real phone in portrait and landscape (or the emulator), rotating mid-slide, with and without reduced motion, and in the Android build.

## References

- Prototypes, built as standalone pages from the course's own slide text (private to the author; the source is in each page's HTML): Big History timeline https://claude.ai/artifact/2TRRX1D17Rqaub2YPnbYCF and cosmological era https://claude.ai/artifact/9gs7WTb2wwVhgfLgeKR87W; Docker https://claude.ai/artifact/DstgDPSMFarHvv7rYJJHTG; Bash https://claude.ai/artifact/BRi1X8UEaR1vkNYvMm9Ew4; JavaScript https://claude.ai/artifact/WDdXiBp2RB5jP2kKP2CWkA.
- ADR-031 (stage engine in the app, stage module per course).
- CTX-005 (stage suitability by course): a first-pass rating of every course against the four tests.
- ADR-019 (Pinia slide-store bridge), ADR-022 (e2e selector lockstep), PRD-012 (display-only `SlideInterface` field precedent), CTX-002 (pedagogical approach), including its Animation section: the substantial-versus-superficial thesis and the four tests (removal, meaning, continuity, content dependence) used to review a stage.

## Resolved questions

Resolved with the owner on 2026-12-07; each answer is in `DEC-013.jsonl`.

1. **Module language: TypeScript.** The `StageModule` contract is checked by `yarn type-check`.
2. **YAML shape: a `<stage>/<state>` string**, for example `stage: timeline/eras`, split on the first slash.
3. **Behaviour across a non-stage slide: resume.** The stage keeps its last scalar values, so a question in the middle of a run of stage slides does not reset the scene.
4. **First view: animate in; draw complete on reload.** The first slide builds the scene from its resting state. The restored path draws the slide's state immediately.

## WebGL investigation

Investigated 2026-12-07 (TSK T-008). Outcome: **stay on canvas 2D; no WebGL decision is made.** WebGL becomes a separate decision if a stage needs something canvas 2D cannot do.

**What WebGL would add.** Lit surfaces, depth-correct solids and very large point counts (a star field of many thousands of points). Wireframes, orbits, points and simple solids are within reach of canvas 2D with a projection helper (T-165).

**Findings:**
- **Code-only rule.** Raw WebGL with shaders as text source keeps the rule. Any 3D library would break it, as it would be a rendering dependency.
- **Context loss.** A WebGL context can be lost at any time and every buffer, texture, shader and program must be recreated on restore. The loss handler must call `preventDefault()` or the context cannot be restored, and the render loop must stop while it is lost ([Khronos: handling context lost](https://wikis.khronos.org/webgl/HandlingContextLost), [WEBGL_lose_context](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_lose_context)). The `WEBGL_lose_context` extension can simulate loss in tests. The stage engine's pure-function-of-scalars design helps here, since a restore is a redraw from the current scalars plus re-creating GPU resources.
- **Testing.** The suite uses Vitest with jsdom (`vitest.config.ts`). A mock context such as [`vitest-webgl-canvas-mock`](https://npmjs.com/package/vitest-webgl-canvas-mock) tests call flow only, not shaders or pixels. Shader compilation and rendered output need a real browser (Vitest browser mode or Playwright), and `headless-gl` supports WebGL 1 only ([three.js forum thread](https://discourse.threejs.org/t/suggestions-for-unit-testing-with-headless-gl-and-webgl-2/66891)). Adding a mock package would be a dev dependency, not a runtime one, but it still needs approval under the repository's dependency rules.
- **Android (Capacitor).** The app has `minSdkVersion = 23`. I found no source confirming WebGL 2 on API 23 WebViews, and no Capacitor-specific guidance. An aggregate survey puts WebGL 2 support at about 98.8% of reports but also shows a performance-caveat share ([web3dsurvey](https://web3dsurvey.com/webgl2)). The only reliable answer is to run a test scene in the Android build and on a low-end device. Electron uses Chromium and is not a concern.
- **Subject need.** Only Big History's cosmological scales are a concrete candidate. Other courses' content has not been reviewed for 3D need beyond the prototyped ones.

**Recommendation.** Build 2D stages first, add the projection helper when the first 3D scene is needed, and do not add WebGL until a scene demonstrably needs lighting or point counts that canvas 2D cannot draw. If that happens, write an ADR covering raw WebGL, the test approach (mock for logic, browser run for rendering), context-loss handling, and a one-off Android check on an API 23 device.
