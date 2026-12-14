import { describe, expect, it } from 'vitest';
import {
  finishedPrefix,
  makePosition,
  resolvePosition,
  unitTarget,
  type Answer,
} from '../../main/course/position/position';

const slides = ['a', 'b', 'c', 'd', 'e'].map((txt) => ({ txt }));
const done = (...txt: string[]): Answer[] => txt.map((t) => ({ txt: t, cont: true }));
const open = (txt: string): Answer => ({ txt, cont: false });
const at = (index: number) => ({ kind: 'slide', index });

describe('resolvePosition without a stored position', () => {
  it('starts at the first slide', () => expect(resolvePosition(slides, [])).toEqual(at(0)));
  it('returns to an answered slide not yet continued', () =>
    expect(resolvePosition(slides, [...done('a'), open('b')])).toEqual(at(1)));
  it('follows the last record', () => expect(resolvePosition(slides, done('a', 'b'))).toEqual(at(2)));
  it('skips finished slides ahead', () => expect(resolvePosition(slides, done('c', 'a', 'b'))).toEqual(at(3)));
  it('asks for a choice when only earlier slides are left', () =>
    expect(resolvePosition(slides, done('d', 'e'))).toEqual({ kind: 'choose' }));
  it('is done when nothing is left', () =>
    expect(resolvePosition(slides, done('a', 'b', 'c', 'd', 'e'))).toEqual({ kind: 'done' }));
  it('uses the latest record still in the course', () =>
    expect(resolvePosition(slides, done('a', 'b', 'gone'))).toEqual(at(2)));
  it('starts over when no record is in the course', () =>
    expect(resolvePosition(slides, done('gone'))).toEqual(at(0)));
});

describe('resolvePosition with a stored position', () => {
  const answers = done('a', 'b');
  it('goes where it says', () =>
    expect(resolvePosition(slides, answers, makePosition(slides, 3, answers))).toEqual(at(3)));
  it('moves on from a finished slide', () =>
    expect(resolvePosition(slides, answers, makePosition(slides, 0, answers))).toEqual(at(2)));
  it.each([
    ['the answers have grown', [...answers, open('c')], at(2)],
    ['the answers have shrunk', done('a'), at(1)],
  ])('is ignored once %s', (_why, now, expected) =>
    expect(resolvePosition(slides, now, makePosition(slides, 4, answers))).toEqual(expected),
  );
  it.each([undefined, null, {}, { txt: 'd' }, 'x', { txt: 'zz', index: 1, count: 2, last: 'b' }])(
    'ignores %j',
    (bad) => expect(resolvePosition(slides, answers, bad as never)).toEqual(at(2)),
  );
  it('finds its slide again after the course changes', () => {
    const stored = makePosition(slides, 3, answers);
    expect(resolvePosition([{ txt: 'new' }, ...slides], answers, stored)).toEqual(at(4));
  });
  it('tells repeated text apart by index', () => {
    const repeats = ['x', 'r', 'y', 'r'].map((txt) => ({ txt }));
    expect(resolvePosition(repeats, [], makePosition(repeats, 3, []))).toEqual(at(3));
  });
});

describe('slides without text', () => {
  const blank = [{ txt: 'a' }, { txt: '' }, { txt: 'c' }];
  it('are still shown', () => expect(resolvePosition(blank, done('a'))).toEqual(at(1)));
  it('do not keep a course from finishing', () =>
    expect(resolvePosition(blank, done('a', 'c'))).toEqual({ kind: 'done' }));
});

describe('unitTarget', () => {
  const range = { start: 2, end: 4 };
  it('starts a new unit at its first slide', () => expect(unitTarget(slides, range, done('a'))).toBe(2));
  it('resumes at the first unfinished slide', () => expect(unitTarget(slides, range, done('c'))).toBe(3));
  it('has nowhere to go in a finished unit', () =>
    expect(unitTarget(slides, range, done('c', 'd'))).toBeUndefined());
});

describe('finishedPrefix', () => {
  it('stops at the first unfinished slide', () => expect(finishedPrefix(slides, done('a', 'b', 'd'))).toBe(2));
  it('covers the whole course when finished', () =>
    expect(finishedPrefix(slides, done('a', 'b', 'c', 'd', 'e'))).toBe(5));
});
