import { localAsync, localSync, appRegistry } from '../infrastructure/storage/storageInit';
import { registerReviewSchemas, registerScheduleSchema, registerHighestReachedSchema } from '../infrastructure/storage/schemas/spoonfeederSchemas';
import type { ReviewRecord, ReviewDraftState } from './reviewTypes';
import type { ScheduleEntry } from './scheduleLadder';

export type ScheduleStore = Record<string, ScheduleEntry>;

function ensureReviewRegistered(courseName: string): void {
  if (appRegistry.getSchema(`reviews_${courseName}`) === undefined) {
    registerReviewSchemas(appRegistry, courseName);
  }
}

export async function appendReviewRecord(
  record: ReviewRecord,
  courseName: string,
): Promise<void> {
  ensureReviewRegistered(courseName);
  const key = `reviews_${courseName}`;
  const existing = (await localAsync.get<ReviewRecord[]>(key)) ?? [];
  await localAsync.set(key, [...existing, record]);
}

export async function getReviewRecords(courseName: string): Promise<ReviewRecord[]> {
  ensureReviewRegistered(courseName);
  return (await localAsync.get<ReviewRecord[]>(`reviews_${courseName}`)) ?? [];
}

export async function getMostRecentRecord(
  scopeKey: string,
  courseName: string,
): Promise<ReviewRecord | undefined> {
  const all = await getReviewRecords(courseName);
  const forScope = all.filter((r) => r.scopeKey === scopeKey);
  return forScope.length > 0 ? forScope[forScope.length - 1] : undefined;
}

export async function saveDraftState(
  draft: ReviewDraftState,
  courseName: string,
): Promise<void> {
  ensureReviewRegistered(courseName);
  await localAsync.set(`review_draft_${courseName}`, draft);
}

export async function getDraftState(
  courseName: string,
): Promise<ReviewDraftState | undefined> {
  ensureReviewRegistered(courseName);
  return localAsync.get<ReviewDraftState>(`review_draft_${courseName}`);
}

export async function clearDraftState(courseName: string): Promise<void> {
  ensureReviewRegistered(courseName);
  await localAsync.remove(`review_draft_${courseName}`);
}

function highestKey(courseName: string): string {
  return `highest_reached_${courseName}`;
}

function ensureHighestRegistered(courseName: string): void {
  if (appRegistry.getSchema(highestKey(courseName)) === undefined) {
    registerHighestReachedSchema(appRegistry, courseName);
  }
}

function readLegacySessionIndex(courseName: string): number {
  const raw = sessionStorage.getItem(highestKey(courseName));
  const n = raw !== null ? parseInt(raw, 10) : NaN;
  return Number.isNaN(n) ? -1 : n;
}

/**
 * Highest slide index the learner has reached, durable across sessions
 * (PRD-008). Until a durable value exists, a legacy sessionStorage value from
 * before this change is honoured. -1 when nothing has been reached.
 */
export function getHighestReachedIndex(courseName: string): number {
  ensureHighestRegistered(courseName);
  const stored = localSync.get<number>(highestKey(courseName));
  return stored !== undefined ? stored : readLegacySessionIndex(courseName);
}

/** Only ever increases. */
export function setHighestReachedIndex(index: number, courseName: string): void {
  if (index > getHighestReachedIndex(courseName)) {
    localSync.set(highestKey(courseName), index);
  }
}

/**
 * One-time carry-over on course load: persist any legacy session value and
 * raise the index to the learner's restored course position, so learners with
 * prior progress are not locked out after upgrade.
 */
export function reconcileHighestReached(courseName: string, restoredFloor: number): void {
  ensureHighestRegistered(courseName);
  const current = getHighestReachedIndex(courseName);
  const next = Math.max(current, restoredFloor);
  if (next > -1 && localSync.get<number>(highestKey(courseName)) !== next) {
    localSync.set(highestKey(courseName), next);
  }
}

function ensureScheduleRegistered(courseName: string): void {
  if (appRegistry.getSchema(`srs_${courseName}`) === undefined) {
    registerScheduleSchema(appRegistry, courseName);
  }
}

/** Corrupt or missing data reads as an empty store (the adapter clears bad keys). */
export async function getSchedule(courseName: string): Promise<ScheduleStore> {
  ensureScheduleRegistered(courseName);
  return (await localAsync.get<ScheduleStore>(`srs_${courseName}`)) ?? {};
}

export async function saveSchedule(store: ScheduleStore, courseName: string): Promise<void> {
  ensureScheduleRegistered(courseName);
  await localAsync.set(`srs_${courseName}`, store);
}

export async function clearSchedule(courseName: string): Promise<void> {
  ensureScheduleRegistered(courseName);
  await localAsync.remove(`srs_${courseName}`);
}

let scheduleQueue: Promise<unknown> = Promise.resolve();

/** Serialised read-modify-write so rapid answers never lose updates. */
export function updateSchedule(
  courseName: string,
  fn: (store: ScheduleStore) => ScheduleStore,
): Promise<ScheduleStore> {
  const run = scheduleQueue.then(async () => {
    const prev = await getSchedule(courseName);
    const next = fn(prev);
    // An empty store carries no information; don't write one on every course load.
    if (Object.keys(prev).length === 0 && Object.keys(next).length === 0) return next;
    await saveSchedule(next, courseName);
    return next;
  });
  scheduleQueue = run.catch(() => undefined);
  return run;
}
