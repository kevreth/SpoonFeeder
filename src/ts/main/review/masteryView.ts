import { systemTzOffset, type TzOffsetFn } from './localDay';
import { computeDuePool } from './dueReview';
import { liveKeys, type KeyIndex } from './scheduleKeys';
import { LEARNING_MAX_BOX, type ScheduleEntry } from './scheduleLadder';
import { isMastered } from './scheduleModel';

/**
 * Mastery view (PRD-009). Everything here is derived from the stored schedule;
 * nothing is persisted. See ADR-027 for the ladder and the mastered rule.
 */
export type MasteryBucket = 'notStarted' | 'learning' | 'comfortable' | 'mastered';

export interface ScopeMastery {
  /** Schedulable items in the scope; always the sum of the four buckets. */
  total: number;
  notStarted: number;
  learning: number;
  comfortable: number;
  mastered: number;
  /** Items in the scope that are in the Due pool right now. */
  due: number;
}

type Store = Record<string, ScheduleEntry>;

export function bucketFor(entry: ScheduleEntry | undefined): MasteryBucket {
  if (!entry) return 'notStarted';
  if (isMastered(entry)) return 'mastered';
  return entry.box <= LEARNING_MAX_BOX ? 'learning' : 'comfortable';
}

/**
 * Bucket counts for the items in `scope`. Entries for keys outside the scope
 * (including orphans) are ignored; duplicate keys count once because the key
 * index already collapses them.
 */
export function computeScopeMastery(
  store: Store,
  scope: KeyIndex,
  now: number,
  offset: TzOffsetFn = systemTzOffset,
): ScopeMastery {
  const result: ScopeMastery = {
    total: 0,
    notStarted: 0,
    learning: 0,
    comfortable: 0,
    mastered: 0,
    due: 0,
  };
  for (const key of liveKeys(scope)) {
    result.total++;
    result[bucketFor(store[key])]++;
  }
  result.due = computeDuePool(store, scope, now, offset).length;
  return result;
}
