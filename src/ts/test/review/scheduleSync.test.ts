import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  parseSaveTimestamp, seedSchedule, pruneOrphans, reportDuplicateKeys, resetReportedDuplicates,
} from '../../main/review/scheduleSync';
import { buildKeyIndex } from '../../main/review/scheduleKeys';
import { TelemetryBus } from '../../main/infrastructure/telemetry/TelemetryBus';
import { FakeClock } from '../../main/infrastructure/clocks/FakeClock';
import { addLocalDays } from '../../main/review/localDay';
import type { ScheduleEntry } from '../../main/review/scheduleLadder';
import type { SlideInterface } from '../../main/slide/slideInterface';
import type { SaveData } from '../../main/dataaccess/saveData/saveData';

const off = () => 0;
const NOW = Date.UTC(2026, 10, 30, 12);

const mc = (txt: string, ans = 'a') =>
  ({ type: 'mc', txt, ans, o: ['a', 'b', 'c'], isExercise: true }) as unknown as SlideInterface;
const save = (txt: string, result: string, ts = '20260610120000') =>
  ({ txt, result, ts, cont: false }) as unknown as SaveData;
const entry = (key: string): ScheduleEntry => ({ key, box: 3, streak: 3, lastSeen: 1, due: 2 });

describe('parseSaveTimestamp', () => {
  it('reads the 0-based-month format written by timestampNow', () => {
    // month field "05" is June (getUTCMonth is 0-based)
    expect(parseSaveTimestamp('20260510123045')).toBe(Date.UTC(2026, 5, 10, 12, 30, 45) - 0);
  });
  it('rejects malformed values', () => {
    expect(parseSaveTimestamp('')).toBeUndefined();
    expect(parseSaveTimestamp('abc')).toBeUndefined();
  });
});

describe('seedSchedule', () => {
  const idx = buildKeyIndex([mc('A'), mc('B'), mc('C')]);

  it('seeds from saved correctness dated at the save timestamp', () => {
    const seen = parseSaveTimestamp('20260510120000') as number;
    const out = seedSchedule({}, idx, [save('A', 'a', '20260510120000'), save('B', 'b', '20260510120000')], NOW, off);
    expect(out['A']).toMatchObject({ box: 1, streak: 1, lastSeen: seen, due: addLocalDays(seen, 1, off) });
    expect(out['B']).toMatchObject({ box: 0, streak: 0, lastSeen: seen });
    expect(out['C']).toBeUndefined();
  });
  it('falls back to now when the timestamp is unreadable', () => {
    const out = seedSchedule({}, idx, [save('A', 'a', 'bad')], NOW, off);
    expect(out['A'].lastSeen).toBe(NOW);
  });
  it('never overwrites an existing entry', () => {
    const existing = { A: entry('A') };
    expect(seedSchedule(existing, idx, [save('A', 'a')], NOW, off)['A']).toBe(existing['A']);
  });
  it('is idempotent', () => {
    const once = seedSchedule({}, idx, [save('A', 'a')], NOW, off);
    expect(seedSchedule(once, idx, [save('A', 'a')], NOW, off)).toEqual(once);
  });
});

describe('pruneOrphans', () => {
  const idx = buildKeyIndex([mc('A')]);
  it('drops entries missing from the loaded course', () => {
    expect(Object.keys(pruneOrphans({ A: entry('A'), old: entry('old') }, idx))).toEqual(['A']);
  });
  it('never prunes on an empty (failed or partial) load', () => {
    const store = { A: entry('A'), old: entry('old') };
    expect(pruneOrphans(store, buildKeyIndex([]))).toBe(store);
  });
});

describe('reportDuplicateKeys', () => {
  beforeEach(() => resetReportedDuplicates());
  it('emits one telemetry event per duplicate key, once', () => {
    const bus = new TelemetryBus(new FakeClock());
    const spy = vi.spyOn(bus, 'emit');
    reportDuplicateKeys(['q', 'r'], 'bash', bus);
    reportDuplicateKeys(['q'], 'bash', bus);
    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy.mock.calls[0][0]).toMatchObject({ event: 'schedule_duplicate_key', severity: 'warn' });
  });
  it('never throws when telemetry fails', () => {
    const bus = { emit: () => { throw new Error('boom'); } } as unknown as TelemetryBus;
    expect(() => reportDuplicateKeys(['q'], 'x', bus)).not.toThrow();
  });
});
