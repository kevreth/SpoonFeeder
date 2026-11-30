import { describe, it, expect } from 'vitest';
import { computeDuePool, computeDueState, selectDue } from '../../main/review/dueReview';
import { buildKeyIndex } from '../../main/review/scheduleKeys';
import { FakeRng } from '../../main/infrastructure/random/FakeRng';
import type { ScheduleEntry } from '../../main/review/scheduleLadder';
import type { SlideInterface } from '../../main/slide/slideInterface';

const off = () => 0;
const DAY = 86_400_000;
const NOW = Date.UTC(2026, 5, 10, 15);
const TODAY = Date.UTC(2026, 5, 10);

const mc = (txt: string) => ({ type: 'mc', txt }) as unknown as SlideInterface;
const e = (key: string, due: number, lastSeen = TODAY - 5 * DAY): ScheduleEntry => ({
  key, box: 1, streak: 1, due, lastSeen,
});
const store = (...es: ScheduleEntry[]) => Object.fromEntries(es.map((x) => [x.key, x]));

describe('computeDuePool', () => {
  const idx = buildKeyIndex([mc('a'), mc('b'), mc('c')]);

  it('includes only entries due on or before now', () => {
    const pool = computeDuePool(store(e('a', NOW - 1), e('b', NOW), e('c', NOW + 1)), idx, NOW, off);
    expect(pool.map((x) => x.key).sort()).toEqual(['a', 'b']);
  });
  it('excludes keys not in the unlocked index (locked scopes, orphans)', () => {
    const pool = computeDuePool(store(e('a', NOW - 1), e('locked', NOW - 1)), idx, NOW, off);
    expect(pool.map((x) => x.key)).toEqual(['a']);
  });
  it('excludes items answered today', () => {
    const pool = computeDuePool(store(e('a', NOW - 1, TODAY + 1000), e('b', NOW - 1)), idx, NOW, off);
    expect(pool.map((x) => x.key)).toEqual(['b']);
  });
  it('is empty when nothing is due', () => {
    expect(computeDuePool({}, idx, NOW, off)).toEqual([]);
  });
});

describe('computeDueState', () => {
  const idx = buildKeyIndex([mc('a'), mc('b'), mc('c')]);
  it('counts due items and reports the earliest future date', () => {
    const s = computeDueState(
      store(e('a', NOW - 1), e('b', NOW + 3 * DAY), e('c', NOW + 2 * DAY)), idx, NOW, off);
    expect(s).toEqual({ dueCount: 1, nextDue: NOW + 2 * DAY });
  });
  it('no schedule: zero due, no next date', () => {
    expect(computeDueState({}, idx, NOW, off)).toEqual({ dueCount: 0, nextDue: undefined });
  });
});

describe('selectDue', () => {
  const rng = () => { const r = new FakeRng(); r.seed(42); return r; };

  it('orders most overdue first', () => {
    const pool = [e('x', 300), e('y', 100), e('z', 200)];
    expect(selectDue(pool, rng()).map((p) => p.key)).toEqual(['y', 'z', 'x']);
  });
  it('breaks ties with the seeded Rng, reproducibly', () => {
    const pool = Array.from({ length: 8 }, (_, i) => e(`k${i}`, 100));
    const a = selectDue(pool, rng()).map((p) => p.key);
    const b = selectDue(pool, rng()).map((p) => p.key);
    expect(a).toEqual(b);
    expect(a).not.toEqual(pool.map((p) => p.key));
    expect([...a].sort()).toEqual(pool.map((p) => p.key).sort());
  });
  it('defaults to 10 and caps at 20', () => {
    const pool = Array.from({ length: 30 }, (_, i) => e(`k${i}`, i));
    expect(selectDue(pool, rng())).toHaveLength(10);
    expect(selectDue(pool, rng(), 50)).toHaveLength(20);
    expect(selectDue(pool, rng(), 0)).toHaveLength(0);
  });
  it('returns everything when the pool is smaller than the size', () => {
    expect(selectDue([e('a', 1)], rng())).toHaveLength(1);
    expect(selectDue([], rng())).toEqual([]);
  });
});
