import type { SaveData } from '../dataaccess/saveData/saveData';
import type { SlideInterface, AnswerType } from '../slide/slideInterface';
import type { TelemetryBus } from '../infrastructure/telemetry/TelemetryBus';
import { getInstance } from '../slidetype/misc/slideFactory';
import { applyAnswer } from './scheduleModel';
import { systemTzOffset, type TzOffsetFn } from './localDay';
import type { KeyIndex } from './scheduleKeys';
import { liveKeys } from './scheduleKeys';
import type { ScheduleEntry } from './scheduleLadder';

type Store = Record<string, ScheduleEntry>;

/**
 * SaveData timestamps are `YYYYMMDDHHMMSS` in UTC. The month component is
 * the 0-based `getUTCMonth()` (see dataaccess/saveData/date.ts), so it is
 * passed straight to Date.UTC.
 */
export function parseSaveTimestamp(ts: string): number | undefined {
  if (!/^\d{14}$/.test(ts)) return undefined;
  const n = (a: number, b: number) => parseInt(ts.slice(a, b), 10);
  const value = Date.UTC(n(0, 4), n(4, 6), n(6, 8), n(8, 10), n(10, 12), n(12, 14));
  return Number.isNaN(value) ? undefined : value;
}

function isCorrect(raw: SlideInterface, save: SaveData): boolean {
  const instance = getInstance(raw.type);
  instance.setProperties(raw);
  instance.setResults(save.result as AnswerType);
  const evaluation = instance.evaluate();
  return evaluation.responses > 0 && evaluation.correct === evaluation.responses;
}

/**
 * Lazy seeding: exercises with a SaveData record but no schedule entry get one
 * as if that saved answer were a first answer, dated at the save's timestamp.
 * Existing entries are never touched. Vocab has no per-term saves and is skipped.
 */
export function seedSchedule(
  store: Store,
  index: KeyIndex,
  saves: SaveData[],
  now: number,
  offset: TzOffsetFn = systemTzOffset,
): Store {
  const next: Store = { ...store };
  for (const [key, slide] of index.exercises) {
    if (next[key]) continue;
    const save = saves.find((s) => s.txt === slide.txt);
    if (!save) continue;
    let correct: boolean;
    try {
      correct = isCorrect(slide, save);
    } catch {
      continue;
    }
    const seen = parseSaveTimestamp(save.ts) ?? now;
    next[key] = applyAnswer(undefined, key, correct, seen, offset);
  }
  return next;
}

/**
 * Drop entries whose keys are not in the loaded course. A course with no
 * live keys is treated as a failed or partial load and never prunes.
 */
export function pruneOrphans(store: Store, index: KeyIndex): Store {
  const live = liveKeys(index);
  if (live.size === 0) return store;
  const next: Store = {};
  for (const [key, entry] of Object.entries(store)) {
    if (live.has(key)) next[key] = entry;
  }
  return next;
}

const reported = new Set<string>();

/** Report each duplicate key once per page session. Never throws. */
export function reportDuplicateKeys(
  duplicates: string[],
  courseName: string,
  telemetry: TelemetryBus,
): void {
  for (const key of duplicates) {
    const id = `${courseName}\u0000${key}`;
    if (reported.has(id)) continue;
    reported.add(id);
    try {
      telemetry.emit({
        traceId: `srs-duplicate-${courseName}`,
        subsystem: 'quiz',
        event: 'schedule_duplicate_key',
        platform: 'web',
        severity: 'warn',
        metadata: { courseName, key },
      });
    } catch {
      /* telemetry must never break scheduling */
    }
  }
}

/** Test seam. */
export function resetReportedDuplicates(): void {
  reported.clear();
}
