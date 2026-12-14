import { describe, expect, it } from 'vitest';
import { completedBy, isUnlocked } from '../../main/review/unlock';
import type { ReviewBoundary } from '../../main/review/reviewTypes';

// Two units of one lesson: slides 0-1 and 2-3.
const slides = ['a', 'b', 'c', 'd'].map((txt) => ({ txt }));
const sections = [
  { path: [0, 0], start: 0, end: 2 },
  { path: [0], start: 0, end: 2 },
  { path: [1, 0], start: 2, end: 4 },
  { path: [1], start: 2, end: 4 },
  { path: [], start: 0, end: 4 },
];
const b = (scopeType: ReviewBoundary['scopeType'], unitIndex: number, slideIndex: number): ReviewBoundary => ({
  slideIndex,
  scopeKey: `${scopeType}${unitIndex}`,
  scopeType,
  unitIndex,
  unitName: '',
  lessonIndex: 0,
});
const all = [b('lesson', 0, 2), b('unit', 0, 2), b('lesson', 1, 4), b('unit', 1, 4), b('course', 0, 4)];
const done = (...txt: string[]) => txt.map((t) => ({ txt: t, cont: true }));
const keys = (bs: ReviewBoundary[]) => bs.map((x) => x.scopeKey);

describe('isUnlocked', () => {
  const unlocked = (highest: number, ...txt: string[]) =>
    keys(all.filter((x) => isUnlocked(x, highest, slides, sections, done(...txt))));

  it('opens a unit finished out of order, and nothing before it', () =>
    expect(unlocked(0, 'c', 'd')).toEqual(['lesson1', 'unit1']));
  it('opens nothing for a jump that finished nothing', () => expect(unlocked(0, 'c')).toEqual([]));
  it('keeps what was already reached', () => expect(unlocked(2)).toEqual(['lesson0', 'unit0']));
  it('opens the course once everything is finished', () =>
    expect(unlocked(0, 'a', 'b', 'c', 'd')).toEqual(keys(all)));
});

describe('completedBy', () => {
  it('names the lesson and unit that a slide completed', () =>
    expect(keys(completedBy(all, 3, slides, sections, done('c', 'd')))).toEqual(['lesson1', 'unit1']));
  it('names nothing while a slide is left', () =>
    expect(completedBy(all, 3, slides, sections, done('d'))).toEqual([]));
  it('includes the course when the gap filled was the last', () =>
    expect(keys(completedBy(all, 1, slides, sections, done('c', 'd', 'a', 'b')))).toEqual([
      'lesson0',
      'unit0',
      'course0',
    ]));
});
