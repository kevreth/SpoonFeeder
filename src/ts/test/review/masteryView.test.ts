import { describe, it, expect } from 'vitest';
import { bucketFor, computeScopeMastery } from '../../main/review/masteryView';
import { computeDueState } from '../../main/review/dueReview';
import { buildKeyIndex } from '../../main/review/scheduleKeys';
import { LEARNING_MAX_BOX, MAX_BOX, MASTERED_MIN_STREAK, type ScheduleEntry } from '../../main/review/scheduleLadder';
import type { SlideInterface } from '../../main/slide/slideInterface';

const off = () => 0;
const DAY = 86_400_000;
const NOW = Date.UTC(2026, 5, 10, 15);
const TODAY = Date.UTC(2026, 5, 10);

const mc = (txt: string) => ({ type: 'mc', txt }) as unknown as SlideInterface;
const vocab = (terms: string[]) =>
  ({ type: 'vocab', txt: 'v', list: Object.fromEntries(terms.map((t) => [t, `def ${t}`])) }) as unknown as SlideInterface;
const entry = (key: string, box: number, streak = 1, due = NOW + DAY): ScheduleEntry => ({
  key, box, streak, due, lastSeen: TODAY - 5 * DAY,
});
const store = (...es: ScheduleEntry[]) => Object.fromEntries(es.map((x) => [x.key, x]));

describe('bucketFor', () => {
  it('no entry is not started', () => {
    expect(bucketFor(undefined)).toBe('notStarted');
  });
  it('boxes 0..LEARNING_MAX_BOX are learning', () => {
    for (let b = 0; b <= LEARNING_MAX_BOX; b++) expect(bucketFor(entry('k', b))).toBe('learning');
  });
  it('boxes above the learning line, below the top, are getting comfortable', () => {
    for (let b = LEARNING_MAX_BOX + 1; b < MAX_BOX; b++) expect(bucketFor(entry('k', b, 9))).toBe('comfortable');
  });
  it('top box below the mastered streak is getting comfortable', () => {
    expect(bucketFor(entry('k', MAX_BOX, MASTERED_MIN_STREAK - 1))).toBe('comfortable');
  });
  it('top box at the mastered streak is mastered', () => {
    expect(bucketFor(entry('k', MAX_BOX, MASTERED_MIN_STREAK))).toBe('mastered');
    expect(bucketFor(entry('k', MAX_BOX, MASTERED_MIN_STREAK + 5))).toBe('mastered');
  });
  it('uses the documented thresholds (learning 0-2, comfortable 3-4)', () => {
    expect(LEARNING_MAX_BOX).toBe(2);
    expect(MAX_BOX).toBe(5);
  });
});

describe('computeScopeMastery', () => {
  const idx = buildKeyIndex([mc('a'), mc('b'), mc('c'), mc('d')]);

  it('buckets sum to the total', () => {
    const s = computeScopeMastery(
      store(entry('a', 0), entry('b', 3), entry('c', MAX_BOX, MASTERED_MIN_STREAK)), idx, NOW, off);
    expect(s).toMatchObject({ total: 4, notStarted: 1, learning: 1, comfortable: 1, mastered: 1 });
    expect(s.notStarted + s.learning + s.comfortable + s.mastered).toBe(s.total);
  });
  it('an empty schedule is entirely not started', () => {
    expect(computeScopeMastery({}, idx, NOW, off)).toMatchObject({ total: 4, notStarted: 4, due: 0 });
  });
  it('ignores entries outside the scope (orphans, other scopes)', () => {
    const s = computeScopeMastery(store(entry('a', 1), entry('gone', 5, 9), entry('elsewhere', 4)), idx, NOW, off);
    expect(s).toMatchObject({ total: 4, learning: 1, mastered: 0, comfortable: 0, notStarted: 3 });
  });
  it('counts duplicate keys once', () => {
    const dup = buildKeyIndex([mc('a'), mc('a'), mc('b')]);
    expect(computeScopeMastery({}, dup, NOW, off).total).toBe(2);
  });
  it('counts vocab terms by their namespaced key', () => {
    const v = buildKeyIndex([vocab(['t1', 't2', 't3', 't4']), mc('a')]);
    const s = computeScopeMastery(store(entry('vocab:t1', 2), entry('t1', 5, 9)), v, NOW, off);
    expect(s.total).toBe(5);
    expect(s.learning).toBe(1);
    expect(s.mastered).toBe(0);
  });
  it('a vocab list with fewer than four terms contributes nothing', () => {
    expect(computeScopeMastery({}, buildKeyIndex([vocab(['t1', 't2'])]), NOW, off).total).toBe(0);
  });
  it('a scope with no items has zero totals', () => {
    expect(computeScopeMastery({}, buildKeyIndex([]), NOW, off)).toEqual({
      total: 0, notStarted: 0, learning: 0, comfortable: 0, mastered: 0, due: 0,
    });
  });
  it('due follows the Due pool predicate (due now, not answered today)', () => {
    const s = computeScopeMastery(
      store(
        { ...entry('a', 1), due: NOW - 1 },
        { ...entry('b', 1), due: NOW - 1, lastSeen: TODAY + 1000 },
        { ...entry('c', 1), due: NOW + DAY },
      ), idx, NOW, off);
    expect(s.due).toBe(1);
  });
  it('due for the full scope equals the Due state count', () => {
    const st = store(
      { ...entry('a', 1), due: NOW - 1 }, { ...entry('b', 2), due: NOW - 2 }, { ...entry('c', 1), due: NOW + DAY });
    expect(computeScopeMastery(st, idx, NOW, off).due).toBe(computeDueState(st, idx, NOW, off).dueCount);
  });
  it('a missed item (reset to box 0) is learning', () => {
    expect(computeScopeMastery(store(entry('a', 0, 0)), idx, NOW, off).learning).toBe(1);
  });
});
