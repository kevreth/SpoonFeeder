/**
 * Spaced-review interval ladder (PRD-007, ADR-027).
 * The only place interval values live; callers never hard-code days.
 */
export interface ScheduleEntry {
  /** Stable exercise identifier: slide `txt`, or `vocab:<term>`. */
  key: string;
  /** 0 (new/lapsed) … MAX_BOX. */
  box: number;
  /** Unix ms of the local-day start on or after which the item is due. */
  due: number;
  /** Unix ms of the last answer. */
  lastSeen: number;
  /** Consecutive correct answers. */
  streak: number;
}

export const MAX_BOX = 5;

/** Days until due after a correct answer, indexed by the box the item was in. */
export const INTERVAL_DAYS_BY_BOX: readonly number[] = [1, 3, 7, 14, 30, 60];

/** Mastered = top box with at least this streak. */
export const MASTERED_MIN_STREAK = 2;

/** Mastery view (PRD-009): boxes 0..this are shown as "learning"; above it, "getting comfortable". */
export const LEARNING_MAX_BOX = 2;

export const DUE_DEFAULT_SIZE = 10;
export const DUE_MAX_SIZE = 20;

export const VOCAB_KEY_PREFIX = 'vocab:';
export const DUE_SCOPE_KEY = 'due';
