import type { Course } from '../course/courseData/course';
import type { SlideInterface } from '../slide/slideInterface';
import { SaveData } from '../dataaccess/saveData/saveData';
import { COURSE_NAME } from '../dataaccess/webstorage/webStorage';
import { CourseFile } from '../course/courseData/courseFile';
import { appClock, appTelemetry } from '../infrastructure/storage/storageInit';
import { RealRng } from '../infrastructure/random/RealRng';
import type { Rng } from '../infrastructure/random/Rng';
import { buildBoundaryMap, extractPool } from './reviewExtractor';
import { getHighestReachedIndex, getSchedule, updateSchedule } from './reviewStorage';
import type { ReviewBoundary } from './reviewTypes';
import { buildKeyIndex, scheduleKeyFor, type KeyIndex } from './scheduleKeys';
import { applyAnswer } from './scheduleModel';
import { pruneOrphans, reportDuplicateKeys, seedSchedule } from './scheduleSync';
import {
  buildDueSlides,
  computeDuePool,
  computeDueState,
  selectDue,
  type DueState,
} from './dueReview';
import { DUE_SCOPE_KEY } from './scheduleLadder';
import { setCourseLoadedHook, setFirstAnswerHook } from './reviewBridge';

const rng: Rng = new RealRng();

type DueListener = (state: DueState) => void;
const listeners = new Set<DueListener>();

export function subscribeDue(fn: DueListener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const DUE_BOUNDARY: ReviewBoundary = {
  slideIndex: 0,
  scopeKey: DUE_SCOPE_KEY,
  scopeType: 'due',
  unitIndex: 0,
  unitName: '',
};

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
  for (const b of bmap) {
    if (highest >= b.slideIndex) pool.push(...extractPool(course, b, 'focused'));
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

/** Seed from SaveData, prune orphans, report duplicates. Runs once per successful course load. */
export async function onCourseLoaded(course: Course): Promise<void> {
  const courseName = COURSE_NAME.get();
  if (!courseName) return;
  const { full } = buildIndexes(course, courseName);
  reportDuplicateKeys(full.duplicates, courseName, appTelemetry);
  const saves = await SaveData.get();
  await updateSchedule(courseName, (store) =>
    pruneOrphans(seedSchedule(store, full, saves, appClock.now()), full),
  );
  await refreshDueState();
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
