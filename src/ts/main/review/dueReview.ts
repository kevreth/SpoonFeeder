import type { SlideInterface } from '../slide/slideInterface';
import type { Rng } from '../infrastructure/random/Rng';
import { getInstance } from '../slidetype/misc/slideFactory';
import { startOfLocalDay, systemTzOffset, type TzOffsetFn } from './localDay';
import { liveKeys, type KeyIndex } from './scheduleKeys';
import { DUE_DEFAULT_SIZE, DUE_MAX_SIZE, type ScheduleEntry } from './scheduleLadder';
import { vocabTermToMc } from './reviewSelector';

type Store = Record<string, ScheduleEntry>;

export interface DueState {
  /** Items ready for another look (uncapped). */
  dueCount: number;
  /** Earliest future due date among live items, if any. */
  nextDue: number | undefined;
}

/**
 * Entries due now: due on or before `now`, matching a live exercise in an
 * unlocked (completed) scope, and not answered today.
 */
export function computeDuePool(
  store: Store,
  unlocked: KeyIndex,
  now: number,
  offset: TzOffsetFn = systemTzOffset,
): ScheduleEntry[] {
  const live = liveKeys(unlocked);
  const today = startOfLocalDay(now, offset);
  return Object.values(store).filter(
    (e) => live.has(e.key) && e.due <= now && e.lastSeen < today,
  );
}

export function computeDueState(
  store: Store,
  unlocked: KeyIndex,
  now: number,
  offset: TzOffsetFn = systemTzOffset,
): DueState {
  const live = liveKeys(unlocked);
  const pool = computeDuePool(store, unlocked, now, offset);
  const future = Object.values(store)
    .filter((e) => live.has(e.key) && e.due > now)
    .map((e) => e.due);
  return {
    dueCount: pool.length,
    nextDue: future.length > 0 ? Math.min(...future) : undefined,
  };
}

function shuffleWith<T>(items: T[], rng: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Most overdue first; ties broken with the app Rng. Size defaults to 10, capped at 20. */
export function selectDue(
  pool: ScheduleEntry[],
  rng: Rng,
  size: number = DUE_DEFAULT_SIZE,
): ScheduleEntry[] {
  const n = Math.max(0, Math.min(size, DUE_MAX_SIZE));
  return shuffleWith(pool, rng)
    .sort((a, b) => a.due - b.due) // stable: shuffled order survives within ties
    .slice(0, n);
}

/** Turn selected entries into session slides. Unresolvable entries are skipped. */
export function buildDueSlides(selected: ScheduleEntry[], index: KeyIndex): SlideInterface[] {
  const out: SlideInterface[] = [];
  for (const entry of selected) {
    const ex = index.exercises.get(entry.key);
    if (ex) {
      const instance = getInstance(ex.type);
      instance.setProperties(ex);
      out.push(instance);
      continue;
    }
    const v = index.vocab.get(entry.key);
    if (v) {
      const mc = vocabTermToMc(v.slide, v.term);
      if (mc) out.push(mc);
    }
  }
  return out;
}
