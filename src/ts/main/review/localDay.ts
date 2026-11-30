/**
 * Local-day arithmetic. `Clock` only exposes now(), so calendar maths lives
 * here with an injectable timezone offset (ADR-001, ADR-011).
 */

/** Minutes to add to local time to get UTC at the given instant (Date#getTimezoneOffset semantics). */
export type TzOffsetFn = (ts: number) => number;

export const systemTzOffset: TzOffsetFn = (ts) => new Date(ts).getTimezoneOffset();

const MINUTE = 60_000;
const DAY = 86_400_000;

function toWall(ts: number, offset: TzOffsetFn): number {
  return ts - offset(ts) * MINUTE;
}

function fromWall(wall: number, offset: TzOffsetFn): number {
  const guess = wall + offset(wall) * MINUTE;
  return wall + offset(guess) * MINUTE;
}

/** Instant at which the local day containing `ts` began. */
export function startOfLocalDay(ts: number, offset: TzOffsetFn = systemTzOffset): number {
  return fromWall(Math.floor(toWall(ts, offset) / DAY) * DAY, offset);
}

/** Start of the local day `days` calendar days after the day containing `ts`. */
export function addLocalDays(ts: number, days: number, offset: TzOffsetFn = systemTzOffset): number {
  return fromWall((Math.floor(toWall(ts, offset) / DAY) + days) * DAY, offset);
}
