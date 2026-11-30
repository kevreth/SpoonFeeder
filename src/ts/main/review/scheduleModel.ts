import {
  INTERVAL_DAYS_BY_BOX,
  MASTERED_MIN_STREAK,
  MAX_BOX,
  type ScheduleEntry,
} from './scheduleLadder';
import { addLocalDays, systemTzOffset, type TzOffsetFn } from './localDay';

/**
 * Pure transition. `prev` undefined means a first answer (treated as box 0).
 * Correct advances one box and sets due from the ladder; incorrect resets to
 * box 0, due the start of the next local day.
 */
export function applyAnswer(
  prev: ScheduleEntry | undefined,
  key: string,
  correct: boolean,
  now: number,
  offset: TzOffsetFn = systemTzOffset,
): ScheduleEntry {
  const box = prev?.box ?? 0;
  if (!correct) {
    return { key, box: 0, streak: 0, lastSeen: now, due: addLocalDays(now, 1, offset) };
  }
  return {
    key,
    box: Math.min(box + 1, MAX_BOX),
    streak: (prev?.streak ?? 0) + 1,
    lastSeen: now,
    due: addLocalDays(now, INTERVAL_DAYS_BY_BOX[box], offset),
  };
}

/** Derived, never stored. */
export function isMastered(entry: ScheduleEntry): boolean {
  return entry.box === MAX_BOX && entry.streak >= MASTERED_MIN_STREAK;
}
