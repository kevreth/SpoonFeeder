import { describe, it, expect } from 'vitest';
import { startOfLocalDay, addLocalDays, type TzOffsetFn } from '../../main/review/localDay';

const H = 3_600_000;
const utc = (y: number, m: number, d: number, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h, mi);

// Fixed UTC-5 (offset minutes = +300), independent of the machine timezone.
const fixed: TzOffsetFn = () => 300;
// America/New_York 2026 DST: spring forward 2026-03-08 07:00Z, fall back 2026-11-01 06:00Z.
const newYork: TzOffsetFn = (ts) =>
  ts >= utc(2026, 3, 8, 7) && ts < utc(2026, 11, 1, 6) ? 240 : 300;

describe('startOfLocalDay (fixed offset)', () => {
  it('returns local midnight', () => {
    // 2026-06-10 03:00Z is 22:00 on 06-09 local
    expect(startOfLocalDay(utc(2026, 6, 10, 3), fixed)).toBe(utc(2026, 6, 9, 5));
  });
  it('is stable on both sides of local midnight', () => {
    const midnight = utc(2026, 6, 10, 5);
    expect(startOfLocalDay(midnight - 1, fixed)).toBe(utc(2026, 6, 9, 5));
    expect(startOfLocalDay(midnight, fixed)).toBe(midnight);
  });
});

describe('addLocalDays', () => {
  it('adds calendar days from the local day start', () => {
    expect(addLocalDays(utc(2026, 6, 10, 3), 1, fixed)).toBe(utc(2026, 6, 10, 5));
    expect(addLocalDays(utc(2026, 6, 10, 3), 7, fixed)).toBe(utc(2026, 6, 16, 5));
  });
  it('0 days is the start of today', () => {
    expect(addLocalDays(utc(2026, 6, 10, 15), 0, fixed)).toBe(utc(2026, 6, 10, 5));
  });
});

describe('daylight-saving transitions (injected offset)', () => {
  it('day across spring-forward is 23 hours', () => {
    const start = utc(2026, 3, 8, 5); // Mar 8 00:00 EST
    expect(startOfLocalDay(utc(2026, 3, 8, 12), newYork)).toBe(start);
    expect(addLocalDays(utc(2026, 3, 8, 12), 1, newYork)).toBe(utc(2026, 3, 9, 4)); // Mar 9 00:00 EDT
    expect(utc(2026, 3, 9, 4) - start).toBe(23 * H);
  });
  it('day across fall-back is 25 hours', () => {
    const start = utc(2026, 11, 1, 4); // Nov 1 00:00 EDT
    expect(startOfLocalDay(utc(2026, 11, 1, 12), newYork)).toBe(start);
    expect(addLocalDays(utc(2026, 11, 1, 12), 1, newYork)).toBe(utc(2026, 11, 2, 5)); // Nov 2 00:00 EST
    expect(utc(2026, 11, 2, 5) - start).toBe(25 * H);
  });
  it('a 3-day interval spanning spring-forward lands on local midnight', () => {
    expect(addLocalDays(utc(2026, 3, 7, 17), 3, newYork)).toBe(utc(2026, 3, 10, 4));
  });
});
