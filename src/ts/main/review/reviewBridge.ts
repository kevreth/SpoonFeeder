type PreAdvanceHook = (nextSlideIndex: number) => Promise<void>;

let _hook: PreAdvanceHook | null = null;

export function setPreAdvanceHook(fn: PreAdvanceHook | null): void {
  _hook = fn;
}

export async function firePreAdvanceHook(nextSlideIndex: number): Promise<void> {
  await _hook?.(nextSlideIndex);
}

// ── Spaced-review hooks (PRD-007) ──────────────────────────────────────────
// The slide and course-loading layers must not import the review module
// (it imports them), so they call through these late-bound hooks.

type CourseLoadedHook = (course: unknown) => void;
let _courseLoaded: CourseLoadedHook | null = null;

export function setCourseLoadedHook(fn: CourseLoadedHook | null): void {
  _courseLoaded = fn;
}

export function fireCourseLoaded(course: unknown): void {
  try {
    _courseLoaded?.(course);
  } catch (e) {
    console.error('[review] course-loaded hook failed', e);
  }
}

type FirstAnswerHook = (slide: unknown) => void;
let _firstAnswer: FirstAnswerHook | null = null;

export function setFirstAnswerHook(fn: FirstAnswerHook | null): void {
  _firstAnswer = fn;
}

/** Called from the first-write path of SaveData, after the record is saved. */
export function fireFirstAnswer(slide: unknown): void {
  try {
    _firstAnswer?.(slide);
  } catch (e) {
    console.error('[review] first-answer hook failed', e);
  }
}
