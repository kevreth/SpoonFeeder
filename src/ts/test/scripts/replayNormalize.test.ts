import { describe, it, expect } from 'vitest';
import diff from 'microdiff';
import {
  normalizeSnapshot,
  VOLATILE_PLACEHOLDER,
  type StorageSnapshot,
} from '../../../../scripts/replayNormalize';

function snap(local: Record<string, string | null>, session: Record<string, string | null> = {}): StorageSnapshot {
  return { local, session };
}
const wrap = (data: unknown) => JSON.stringify({ version: 1, data });

describe('normalizeSnapshot', () => {
  it('masks ts in save data so two runs at different times compare equal', () => {
    const a = snap({ test: wrap([{ txt: 'q', result: '', ts: '20260709022210', cont: false }]) });
    const b = snap({ test: wrap([{ txt: 'q', result: '', ts: '20261130101010', cont: false }]) });
    expect(diff(normalizeSnapshot(a), normalizeSnapshot(b))).toEqual([]);
  });

  it('masks lastSeen, due and review date', () => {
    const a = snap({
      srs_x: wrap({ k: { key: 'k', box: 1, due: 1, lastSeen: 2, streak: 1 } }),
      reviews_x: wrap([{ scopeKey: 'u0', date: 5, correct: 1, total: 2 }]),
    });
    const b = snap({
      srs_x: wrap({ k: { key: 'k', box: 1, due: 900, lastSeen: 800, streak: 1 } }),
      reviews_x: wrap([{ scopeKey: 'u0', date: 77, correct: 1, total: 2 }]),
    });
    expect(diff(normalizeSnapshot(a), normalizeSnapshot(b))).toEqual([]);
    expect(normalizeSnapshot(a).local.srs_x).toContain(VOLATILE_PLACEHOLDER);
  });

  it('still reports structural differences', () => {
    const a = snap({ srs_x: wrap({ k: { box: 1, due: 1 } }) });
    const b = snap({ srs_x: wrap({ k: { box: 2, due: 1 } }) });
    expect(diff(normalizeSnapshot(a), normalizeSnapshot(b)).length).toBeGreaterThan(0);
  });

  it('reports added and removed keys', () => {
    const a = snap({ a: wrap(1) });
    const b = snap({ a: wrap(1), srs_x: wrap({}) });
    expect(diff(normalizeSnapshot(a), normalizeSnapshot(b))).toHaveLength(1);
  });

  it('leaves non-JSON and null values untouched', () => {
    const out = normalizeSnapshot(snap({ a: 'not json', b: null }, { mute: 'true' }));
    expect(out.local).toEqual({ a: 'not json', b: null });
    expect(out.session).toEqual({ mute: 'true' });
  });
});
