/**
 * Where the learner is (PRD-026, ADR-036). Pure: every part of the app that
 * needs the position gets it from here.
 */
export interface Slideish {
  txt: string;
}

export interface Answer {
  txt: string;
  cont: boolean;
}

/** Stored under `position_<course>`, apart from the answers. */
export interface StoredPosition {
  txt: string;
  index: number;
  /** Length and last key of the answer list when written, to notice changes. */
  count: number;
  last: string;
  /** Continue was used on this slide. */
  passed?: boolean | undefined;
}

/** A slide to show; nothing left anywhere; or work left only behind us. */
export type Target = { kind: 'slide'; index: number } | { kind: 'done' } | { kind: 'choose' };

export interface Range {
  start: number;
  end: number;
}

/** A slide is finished once its answer was continued past. */
export function finishedTexts(answers: Answer[]): Set<string> {
  return new Set(answers.filter((a) => a.cont).map((a) => a.txt));
}

const isFinished = (slide: Slideish, finished: Set<string>) => finished.has(slide.txt);

/** Slides without text are never recorded, so they cannot be left to do. */
const isLeft = (slide: Slideish, finished: Set<string>) => slide.txt !== '' && !finished.has(slide.txt);

export function allFinished(slides: Slideish[], range: Range, answers: Answer[]): boolean {
  const finished = finishedTexts(answers);
  const inside = slides.slice(range.start, range.end);
  return inside.length > 0 && !inside.some((s) => isLeft(s, finished));
}

/** How many slides from the start are finished without a gap. */
export function finishedPrefix(slides: Slideish[], answers: Answer[]): number {
  const finished = finishedTexts(answers);
  const first = slides.findIndex((s) => isLeft(s, finished));
  return first < 0 ? slides.length : first;
}

/** Where Continue goes from a slide: the next unfinished one in course order. */
export function after(slides: Slideish[], answers: Answer[], index: number): Target {
  const finished = finishedTexts(answers);
  for (let i = index + 1; i < slides.length; i++)
    if (!isFinished(slides[i]!, finished)) return { kind: 'slide', index: i };
  return slides.some((s) => isLeft(s, finished)) ? { kind: 'choose' } : { kind: 'done' };
}

/** The first unfinished slide of a unit; undefined when the unit is finished. */
export function unitTarget(slides: Slideish[], range: Range, answers: Answer[]): number | undefined {
  if (allFinished(slides, range, answers)) return undefined;
  const finished = finishedTexts(answers);
  for (let i = range.start; i < range.end; i++) if (!isFinished(slides[i]!, finished)) return i;
  return undefined;
}

export function makePosition(
  slides: Slideish[],
  index: number,
  answers: Answer[],
  passed = false,
): StoredPosition {
  const last = answers[answers.length - 1]?.txt ?? '';
  return { txt: slides[index]!.txt, index, count: answers.length, last, ...(passed && { passed }) };
}

/** The slide a stored position names: at its index, or the nearest with its text. */
export function locate(slides: Slideish[], stored: StoredPosition): number | undefined {
  if (slides[stored.index]?.txt === stored.txt) return stored.index;
  if (stored.txt === '') return undefined;
  const distance = (i: number) => Math.abs(i - stored.index);
  return slides
    .map((s, i) => (s.txt === stored.txt ? i : -1))
    .filter((i) => i >= 0)
    .sort((a, b) => distance(a) - distance(b))[0];
}

const isCurrent = (stored: StoredPosition | undefined, answers: Answer[]): stored is StoredPosition =>
  typeof stored?.txt === 'string' &&
  stored.count === answers.length &&
  stored.last === (answers[answers.length - 1]?.txt ?? '');

/** The position before unit selection: the last record says where we are. */
function fromAnswers(slides: Slideish[], answers: Answer[]): Target {
  for (let a = answers.length - 1; a >= 0; a--) {
    const index = slides.findIndex((s) => s.txt === answers[a]!.txt);
    if (index < 0) continue; // no longer in the course
    return answers[a]!.cont ? after(slides, answers, index) : { kind: 'slide', index };
  }
  return { kind: 'slide', index: 0 };
}

export function resolvePosition(slides: Slideish[], answers: Answer[], stored?: StoredPosition): Target {
  const index = isCurrent(stored, answers) ? locate(slides, stored) : undefined;
  if (index === undefined) return fromAnswers(slides, answers);
  if (stored!.passed || isFinished(slides[index]!, finishedTexts(answers))) return after(slides, answers, index);
  return { kind: 'slide', index };
}

/** How much of a range is finished, counting slides that can be. */
export function progress(slides: Slideish[], range: Range, answers: Answer[]): { finished: number; total: number } {
  const finished = finishedTexts(answers);
  const inside = slides.slice(range.start, range.end).filter((s) => s.txt !== '');
  return { finished: inside.filter((s) => finished.has(s.txt)).length, total: inside.length };
}
