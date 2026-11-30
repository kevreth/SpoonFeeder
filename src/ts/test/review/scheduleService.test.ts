import { describe, it, expect, beforeEach } from 'vitest';
import { Course, Unit, Lesson, Module } from '../../main/course/courseData/course';
import { CourseFile } from '../../main/course/courseData/courseFile';
import { COURSE_NAME } from '../../main/dataaccess/webstorage/webStorage';
import { SaveData } from '../../main/dataaccess/saveData/saveData';
import { getInstance } from '../../main/slidetype/misc/slideFactory';
import { getSchedule } from '../../main/review/reviewStorage';
import {
  onCourseLoaded, recordFirstAnswer, recordReviewAnswer, getDueState, buildDueReview, subscribeDue,
} from '../../main/review/scheduleService';
import { setHighestReachedIndex } from '../../main/review/reviewStorage';
import { buildBoundaryMap } from '../../main/review/reviewExtractor';
import { vocabTermToMc } from '../../main/review/reviewSelector';
import type { SlideInterface } from '../../main/slide/slideInterface';
import type { AnswerType } from '../../main/slide/slideInterface';

const COURSE = 'svc-course';

const raw = (txt: string, ans = 'a', type = 'mc') =>
  ({ type, txt, ans, o: ['a', 'b', 'c'], isExercise: true, list: {}, set: [] }) as unknown as SlideInterface;

function buildCourse(exercises: SlideInterface[]): Course {
  const course = new Course();
  const unit = new Unit();
  const lesson = new Lesson();
  const mod = new Module();
  mod.name = 'm';
  mod.inst = [];
  mod.exercises = exercises;
  lesson.modules = [mod];
  unit.lessons = [lesson];
  course.units = [unit];
  return course;
}

function answered(txt: string, res: string, ans = 'a'): SlideInterface {
  const s = getInstance('mc');
  s.setProperties(raw(txt, ans));
  s.setRes(res as AnswerType);
  return s;
}

describe('scheduleService', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    COURSE_NAME.set(COURSE);
  });

  it('first main-course answer creates an entry; re-answers do not change it', async () => {
    await recordFirstAnswer(answered('Q1', 'a'));
    const first = (await getSchedule(COURSE))['Q1'];
    expect(first).toMatchObject({ box: 1, streak: 1 });
    await recordFirstAnswer(answered('Q1', 'b'));
    expect((await getSchedule(COURSE))['Q1']).toEqual(first);
  });

  it('first incorrect answer starts at box 0', async () => {
    await recordFirstAnswer(answered('Q1', 'b'));
    expect((await getSchedule(COURSE))['Q1']).toMatchObject({ box: 0, streak: 0 });
  });

  it('non-reviewable slides are never scheduled', async () => {
    const info = getInstance('info');
    info.txt = 'just info';
    await recordFirstAnswer(info);
    expect(await getSchedule(COURSE)).toEqual({});
  });

  it('review answers apply the transition every time', async () => {
    await recordReviewAnswer(answered('Q1', 'a'), true);
    await recordReviewAnswer(answered('Q1', 'a'), true);
    expect((await getSchedule(COURSE))['Q1']).toMatchObject({ box: 2, streak: 2 });
    await recordReviewAnswer(answered('Q1', 'b'), false);
    expect((await getSchedule(COURSE))['Q1']).toMatchObject({ box: 0, streak: 0 });
  });

  it('SaveData.set reports first writes only', async () => {
    expect(await SaveData.set('Q9', 'a' as AnswerType, false)).toBe(true);
    expect(await SaveData.set('Q9', 'b' as AnswerType, false)).toBe(false);
    expect(await SaveData.set('', 'a' as AnswerType, false)).toBe(false);
  });

  it('onCourseLoaded seeds from SaveData, prunes orphans, and notifies', async () => {
    await SaveData.set('Q1', 'a' as AnswerType, false);
    localStorage.setItem(
      `srs_${COURSE}`,
      JSON.stringify({ version: 1, data: { gone: { key: 'gone', box: 2, streak: 2, lastSeen: 1, due: 2 } } }),
    );
    let seen = -1;
    subscribeDue((s) => { seen = s.dueCount; });
    const course = buildCourse([raw('Q1'), raw('Q2')]);
    CourseFile.set(course);
    await onCourseLoaded(course);
    const store = await getSchedule(COURSE);
    expect(Object.keys(store)).toEqual(['Q1']);
    expect(seen).toBeGreaterThanOrEqual(0);
  });

  it('an empty course never prunes the schedule', async () => {
    localStorage.setItem(
      `srs_${COURSE}`,
      JSON.stringify({ version: 1, data: { keep: { key: 'keep', box: 2, streak: 2, lastSeen: 1, due: 2 } } }),
    );
    const course = buildCourse([]);
    await onCourseLoaded(course);
    expect(Object.keys(await getSchedule(COURSE))).toEqual(['keep']);
  });

  it('due state only counts completed scopes; due review builds slides', async () => {
    const course = buildCourse([raw('Q1'), raw('Q2')]);
    CourseFile.set(course);
    localStorage.setItem(
      `srs_${COURSE}`,
      JSON.stringify({
        version: 1,
        data: {
          Q1: { key: 'Q1', box: 1, streak: 1, lastSeen: 1, due: 2 },
          Q2: { key: 'Q2', box: 1, streak: 1, lastSeen: 1, due: 2 },
        },
      }),
    );
    expect((await getDueState()).dueCount).toBe(0); // nothing completed yet
    expect(await buildDueReview()).toEqual([]);

    const lessonEnd = buildBoundaryMap(course).find((b) => b.scopeType === 'lesson')!;
    setHighestReachedIndex(lessonEnd.slideIndex, COURSE);
    expect((await getDueState()).dueCount).toBe(2);
    const slides = await buildDueReview();
    expect(slides.map((s) => s.txt).sort()).toEqual(['Q1', 'Q2']);
  });
});

describe('vocabTermToMc', () => {
  const vocab = {
    type: 'vocab', txt: '', list: { a: '1', b: '2', c: '3', d: '4', e: '5' },
  } as unknown as SlideInterface;
  it('builds an mc for the requested term with the right answer among options', () => {
    const mc = vocabTermToMc(vocab, 'c', (x) => [...x])!;
    expect(mc.txt).toBe('c');
    expect(mc.ans).toBe('3');
    expect(mc.o).toContain('3');
    expect(mc.o).toHaveLength(4);
  });
  it('returns null for unknown terms or small lists', () => {
    expect(vocabTermToMc(vocab, 'zzz')).toBeNull();
    expect(vocabTermToMc({ ...vocab, list: { a: '1' } } as unknown as SlideInterface, 'a')).toBeNull();
  });
});
