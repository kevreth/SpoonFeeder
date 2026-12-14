import type { Course } from '../course/courseData/course';
import type { SlideInterface } from '../slide/slideInterface';
import { SaveData } from '../dataaccess/saveData/saveData';
import { COURSE_NAME } from '../dataaccess/webstorage/webStorage';
import { CourseFile } from '../course/courseData/courseFile';
import { appClock, appTelemetry } from '../infrastructure/storage/storageInit';
import { RealRng } from '../infrastructure/random/RealRng';
import type { Rng } from '../infrastructure/random/Rng';
import { buildBoundaryMap, extractPool } from './reviewExtractor';
import {
  getDraftState,
  getHighestReachedIndex,
  getSchedule,
  reconcileHighestReached,
  updateSchedule,
} from './reviewStorage';
import { Json } from '../dataaccess/saveData/saveFile';
import { DUE_BOUNDARY } from './reviewTypes';
import { buildKeyIndex, scheduleKeyFor, type KeyIndex } from './scheduleKeys';
import { computeScopeMastery, type ScopeMastery } from './masteryView';
import { applyAnswer } from './scheduleModel';
import { pruneOrphans, reportDuplicateKeys, seedSchedule } from './scheduleSync';
import { isUnlocked } from './unlock';
import { finishedPrefix } from '../course/position/position';
import {
  buildDueSlides,
  computeDuePool,
  computeDueState,
  selectDue,
  type DueState,
} from './dueReview';
import type { ReviewDraftState } from './reviewTypes';
import { setCourseLoadedHook, setFirstAnswerHook } from './reviewBridge';

const rng: Rng = new RealRng();

type DueListener = (state: DueState) => void;
const listeners = new Set<DueListener>();

export function subscribeDue(fn: DueListener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

type DraftListener = (draft: ReviewDraftState) => void;
const draftListeners = new Set<DraftListener>();

/** Notified once per course load when an unfinished review draft exists (PRD-008). */
export function subscribeDraftOffer(fn: DraftListener): () => void {
  draftListeners.add(fn);
  return () => draftListeners.delete(fn);
}

export { DUE_BOUNDARY };

interface Indexes {
  full: KeyIndex;
  unlocked: KeyIndex;
}

/** Full index covers the whole course; unlocked covers only completed scopes (review PRD §9). */
function buildIndexes(course: Course, courseName: string): Indexes {
  const bmap = buildBoundaryMap(course);
  const courseBoundary = bmap.find((b) => b.scopeType === 'course');
  const full = buildKeyIndex(courseBoundary ? extractPool(course, courseBoundary, 'focused') : []);
  const highest = getHighestReachedIndex(courseName);
  const pool: SlideInterface[] = [];
  const saves = SaveData.getSaved();
  for (const b of bmap) {
    if (isUnlocked(b, highest, Json.get(), Json.sections(), saves)) pool.push(...extractPool(course, b, 'focused'));
  }
  return { full, unlocked: buildKeyIndex(pool) };
}

function current(): { course: Course; courseName: string } | null {
  const course = CourseFile.get();
  const courseName = COURSE_NAME.get();
  return course && courseName ? { course, courseName } : null;
}

export async function getDueState(): Promise<DueState> {
  const ctx = current();
  if (!ctx) return { dueCount: 0, nextDue: undefined };
  const { unlocked } = buildIndexes(ctx.course, ctx.courseName);
  return computeDueState(await getSchedule(ctx.courseName), unlocked, appClock.now());
}

export async function refreshDueState(): Promise<DueState> {
  const state = await getDueState();
  listeners.forEach((fn) => fn(state));
  return state;
}

/**
 * Mastery summary per completed scope, keyed by scope key (`u0_l2`, `u1`, `course`).
 * Locked scopes are omitted (PRD-009). Derived on every call; nothing is stored.
 */
export async function getMasteryByScope(): Promise<Record<string, ScopeMastery>> {
  const ctx = current();
  if (!ctx) return {};
  const store = await getSchedule(ctx.courseName);
  const highest = getHighestReachedIndex(ctx.courseName);
  const now = appClock.now();
  const saves = SaveData.getSaved();
  const out: Record<string, ScopeMastery> = {};
  for (const b of buildBoundaryMap(ctx.course)) {
    if (!isUnlocked(b, highest, Json.get(), Json.sections(), saves)) continue;
    out[b.scopeKey] = computeScopeMastery(store, buildKeyIndex(extractPool(ctx.course, b, 'focused')), now);
  }
  return out;
}

/**
 * How far the learner has got without a gap, so that studying a later unit
 * does not count as reaching everything before it (ADR-037). -1 if nothing.
 */
export function restoredFloor(saves: SaveData[]): number {
  const known = saves.some((save) => Json.findMatchingSlide(save.txt) >= 0);
  return known ? finishedPrefix(Json.get(), saves) : -1;
}

/** Seed from SaveData, prune orphans, report duplicates. Runs once per successful course load. */
export async function onCourseLoaded(course: Course): Promise<void> {
  const courseName = COURSE_NAME.get();
  if (!courseName) return;
  const saves = await SaveData.get();
  reconcileHighestReached(courseName, restoredFloor(saves));
  const { full } = buildIndexes(course, courseName);
  reportDuplicateKeys(full.duplicates, courseName, appTelemetry);
  await updateSchedule(courseName, (store) =>
    pruneOrphans(seedSchedule(store, full, saves, appClock.now()), full),
  );
  await refreshDueState();
  const draft = await getDraftState(courseName);
  if (draft) draftListeners.forEach((fn) => fn(draft));
}

/** Review-session answer: always applies the transition. */
export async function recordReviewAnswer(slide: SlideInterface, correct: boolean): Promise<void> {
  const courseName = COURSE_NAME.get();
  const key = scheduleKeyFor(slide);
  if (!courseName || key === null) return;
  const now = appClock.now();
  await updateSchedule(courseName, (store) => ({
    ...store,
    [key]: applyAnswer(store[key], key, correct, now),
  }));
}

/** First main-course answer: creates an entry only if none exists. */
export async function recordFirstAnswer(slide: SlideInterface): Promise<void> {
  const courseName = COURSE_NAME.get();
  const key = scheduleKeyFor(slide);
  if (!courseName || key === null) return;
  const evaluation = slide.evaluate();
  const correct = evaluation.responses > 0 && evaluation.correct === evaluation.responses;
  const now = appClock.now();
  await updateSchedule(courseName, (store) =>
    store[key] ? store : { ...store, [key]: applyAnswer(undefined, key, correct, now) },
  );
  await refreshDueState();
}

/** Slides for a Due review, or [] when nothing is ready. */
export async function buildDueReview(): Promise<SlideInterface[]> {
  const ctx = current();
  if (!ctx) return [];
  const { unlocked } = buildIndexes(ctx.course, ctx.courseName);
  const store = await getSchedule(ctx.courseName);
  const pool = computeDuePool(store, unlocked, appClock.now());
  return buildDueSlides(selectDue(pool, rng), unlocked);
}

export function installScheduleHooks(): void {
  setCourseLoadedHook((course) => void onCourseLoaded(course as Course));
  setFirstAnswerHook((slide) => void recordFirstAnswer(slide as SlideInterface));
}
