import { describe, it, expect } from 'vitest';
import { applyAnswer, isMastered } from '../../main/review/scheduleModel';
import { INTERVAL_DAYS_BY_BOX, MAX_BOX, type ScheduleEntry } from '../../main/review/scheduleLadder';
import { addLocalDays, type TzOffsetFn } from '../../main/review/localDay';

const off: TzOffsetFn = () => 0; // UTC
const NOW = Date.UTC(2026, 5, 10, 15, 30);
const day = (n: number) => addLocalDays(NOW, n, off);

function entry(box: number, streak = 0): ScheduleEntry {
  return { key: 'k', box, streak, lastSeen: 1, due: 1 };
}

describe('applyAnswer', () => {
  it('first correct answer: box 1, due in 1 day', () => {
    expect(applyAnswer(undefined, 'k', true, NOW, off)).toEqual({
      key: 'k', box: 1, streak: 1, lastSeen: NOW, due: day(1),
    });
  });
  it('first incorrect answer: box 0, due the next local day', () => {
    expect(applyAnswer(undefined, 'k', false, NOW, off)).toEqual({
      key: 'k', box: 0, streak: 0, lastSeen: NOW, due: day(1),
    });
  });

  it.each([
    [0, 1, 1],
    [1, 2, 3],
    [2, 3, 7],
    [3, 4, 14],
    [4, 5, 30],
    [5, 5, 60],
  ])('correct from box %i goes to box %i, due in %i days', (from, to, days) => {
    const next = applyAnswer(entry(from, from), 'k', true, NOW, off);
    expect(next.box).toBe(to);
    expect(next.streak).toBe(from + 1);
    expect(next.due).toBe(day(days));
  });

  it.each([0, 1, 2, 3, 4, 5])('incorrect from box %i resets to box 0, due tomorrow', (from) => {
    const next = applyAnswer(entry(from, 4), 'k', false, NOW, off);
    expect(next).toMatchObject({ box: 0, streak: 0, due: day(1), lastSeen: NOW });
  });

  it('a missed item is never due again today', () => {
    const next = applyAnswer(entry(3), 'k', false, NOW, off);
    expect(next.due).toBeGreaterThan(day(1) - 1);
    expect(next.due).toBeGreaterThan(NOW);
  });

  it('ladder table matches the PRD and the cap holds', () => {
    expect(INTERVAL_DAYS_BY_BOX).toEqual([1, 3, 7, 14, 30, 60]);
    let e: ScheduleEntry | undefined;
    for (let i = 0; i < 10; i++) e = applyAnswer(e, 'k', true, NOW, off);
    expect(e?.box).toBe(MAX_BOX);
  });
});

describe('isMastered', () => {
  it('requires top box and streak >= 2', () => {
    expect(isMastered(entry(5, 2))).toBe(true);
    expect(isMastered(entry(5, 1))).toBe(false);
    expect(isMastered(entry(4, 9))).toBe(false);
  });
});
