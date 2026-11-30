import { localAsync, appRegistry } from '../infrastructure/storage/storageInit';
import { registerReviewSchemas, registerScheduleSchema } from '../infrastructure/storage/schemas/spoonfeederSchemas';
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

export function getHighestReachedIndex(courseName: string): number {
  const raw = sessionStorage.getItem(`highest_reached_${courseName}`);
  return raw !== null ? parseInt(raw, 10) : -1;
}

export function setHighestReachedIndex(index: number, courseName: string): void {
  const current = getHighestReachedIndex(courseName);
  if (index > current) {
    sessionStorage.setItem(`highest_reached_${courseName}`, String(index));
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
    const next = fn(await getSchedule(courseName));
    await saveSchedule(next, courseName);
    return next;
  });
  scheduleQueue = run.catch(() => undefined);
  return run;
}
