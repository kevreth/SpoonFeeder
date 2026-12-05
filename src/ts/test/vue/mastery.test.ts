import { describe, it, expect, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { Course, Unit, Lesson, Module } from '../../main/course/courseData/course';
import { CourseFile } from '../../main/course/courseData/courseFile';
import { COURSE_NAME } from '../../main/dataaccess/webstorage/webStorage';
import { buildBoundaryMap } from '../../main/review/reviewExtractor';
import { setHighestReachedIndex } from '../../main/review/reviewStorage';
import { getDueState, getMasteryByScope, onCourseLoaded } from '../../main/review/scheduleService';
import ReviewMenu from '../../../vue/components/review/ReviewMenu.vue';
import MasteryBar from '../../../vue/components/review/MasteryBar.vue';
import { reviewMenuOpen } from '../../../vue/composables/reviewMenuState';
import type { SlideInterface } from '../../main/slide/slideInterface';

const COURSE = 'mastery-course';
const DAY = 86_400_000;

const raw = (txt: string) =>
  ({ type: 'mc', txt, ans: 'a', o: ['a', 'b'], isExercise: true, list: {}, set: [] }) as unknown as SlideInterface;

function lessonOf(txts: string[]): Lesson {
  const lesson = new Lesson();
  const mod = new Module();
  mod.name = 'm';
  mod.inst = [];
  mod.exercises = txts.map(raw);
  lesson.modules = [mod];
  return lesson;
}

/** Unit 0 has lessons [L1a, L1b] and [L2a]; unit 1 has [L3a]. */
function setup(entries: Record<string, { box: number; streak?: number; due?: number }>, unlockedThrough: string | null) {
  const course = new Course();
  const u0 = new Unit();
  u0.lessons = [lessonOf(['L1a', 'L1b']), lessonOf(['L2a'])];
  const u1 = new Unit();
  u1.lessons = [lessonOf(['L3a'])];
  course.units = [u0, u1];
  CourseFile.set(course);
  COURSE_NAME.set(COURSE);
  const data = Object.fromEntries(
    Object.entries(entries).map(([k, e]) => [
      k,
      { key: k, box: e.box, streak: e.streak ?? 1, lastSeen: 1, due: e.due ?? Date.now() + 30 * DAY },
    ]),
  );
  localStorage.setItem(`srs_${COURSE}`, JSON.stringify({ version: 1, data }));
  const bmap = buildBoundaryMap(course);
  if (unlockedThrough) {
    setHighestReachedIndex(bmap.find((b) => b.scopeKey === unlockedThrough)!.slideIndex, COURSE);
  }
  return bmap;
}

describe('getMasteryByScope', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('omits locked scopes', async () => {
    setup({}, 'u0_l0');
    const m = await getMasteryByScope();
    expect(Object.keys(m)).toEqual(['u0_l0']);
  });

  it('unit and course counts roll up their lessons', async () => {
    setup({ L1a: { box: 1 }, L2a: { box: 5, streak: 2 }, L3a: { box: 3 } }, 'course');
    const m = await getMasteryByScope();
    expect(m['u0_l0']).toMatchObject({ total: 2, learning: 1, notStarted: 1 });
    expect(m['u0_l1']).toMatchObject({ total: 1, mastered: 1 });
    expect(m['u1_l0']).toMatchObject({ total: 1, comfortable: 1 });
    expect(m['u0']).toMatchObject({ total: 3, learning: 1, mastered: 1, notStarted: 1 });
    expect(m['course']).toMatchObject({ total: 4, learning: 1, mastered: 1, comfortable: 1, notStarted: 1 });
  });

  it('course-row due equals the Due badge count once everything is unlocked', async () => {
    setup({ L1a: { box: 1, due: 1 }, L2a: { box: 2, due: 2 }, L3a: { box: 1, due: Date.now() + DAY } }, 'course');
    const m = await getMasteryByScope();
    expect(m['course'].due).toBe(2);
    expect(m['course'].due).toBe((await getDueState()).dueCount);
  });

  it('a course load keeps schedule entries from later units (no orphan pruning of live keys)', async () => {
    const bmap = setup({ L1a: { box: 1 }, L3a: { box: 4 } }, 'course');
    expect(bmap.length).toBeGreaterThan(0);
    await onCourseLoaded(CourseFile.get() as Course);
    const m = await getMasteryByScope();
    expect(m['u1_l0']).toMatchObject({ total: 1, comfortable: 1 });
    expect(JSON.parse(localStorage.getItem(`srs_${COURSE}`)!).data).toHaveProperty('L3a');
  });

  it('is empty when no course is loaded', async () => {
    CourseFile.set(undefined as unknown as Course);
    expect(await getMasteryByScope()).toEqual({});
  });
});

describe('MasteryBar', () => {
  const base = { total: 10, notStarted: 4, learning: 3, comfortable: 1, mastered: 2, due: 0 };

  it('renders a summary, an aria-label with all four counts, and one segment per non-empty bucket', () => {
    const w = mount(MasteryBar, { props: { scopeKey: 'u0', mastery: base } });
    expect(w.get('[data-cy="mastery-text-u0"]').text()).toBe('2 of 10 mastered');
    const label = w.get('[data-cy="mastery-bar-u0"]').attributes('aria-label')!;
    expect(label).toContain('2 mastered');
    expect(label).toContain('1 getting comfortable');
    expect(label).toContain('3 learning');
    expect(label).toContain('4 not started yet');
    expect(w.findAll('.mastery-seg')).toHaveLength(4);
  });
  it('says "Not started yet" when nothing has been answered', () => {
    const w = mount(MasteryBar, { props: { scopeKey: 'u0', mastery: { ...base, notStarted: 10, learning: 0, comfortable: 0, mastered: 0 } } });
    expect(w.get('[data-cy="mastery-text-u0"]').text()).toBe('Not started yet');
    expect(w.findAll('.mastery-seg')).toHaveLength(1);
  });
  it('renders nothing for a scope with no items', () => {
    const w = mount(MasteryBar, { props: { scopeKey: 'u0', mastery: { ...base, total: 0, notStarted: 0, learning: 0, comfortable: 0, mastered: 0 } } });
    expect(w.find('[data-cy="mastery-u0"]').exists()).toBe(false);
  });
  it('shows the due line only when items are ready, in encouraging words', () => {
    expect(mount(MasteryBar, { props: { scopeKey: 'u0', mastery: base } }).find('[data-cy="mastery-due-u0"]').exists()).toBe(false);
    const w = mount(MasteryBar, { props: { scopeKey: 'u0', mastery: { ...base, due: 3 } } });
    expect(w.get('[data-cy="mastery-due-u0"]').text()).toBe('3 ready for another look');
  });
});

describe('ReviewMenu mastery bars', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    reviewMenuOpen.value = true;
  });

  it('shows bars on unlocked rows and none on locked rows', async () => {
    setup({ L1a: { box: 1 } }, 'u0_l0');
    const w = mount(ReviewMenu);
    await flushPromises();
    expect(w.find('[data-cy="mastery-bar-u0_l0"]').exists()).toBe(true);
    expect(w.get('[data-cy="mastery-text-u0_l0"]').text()).toBe('0 of 2 mastered');
    expect(w.find('[data-cy="mastery-bar-u0_l1"]').exists()).toBe(false);
    expect(w.find('[data-cy="mastery-bar-u0"]').exists()).toBe(false);
    expect(w.find('[data-cy="mastery-bar-course"]').exists()).toBe(false);
  });

  it('shows the course row once everything is unlocked', async () => {
    setup({ L1a: { box: 5, streak: 2 }, L1b: { box: 5, streak: 2 } }, 'course');
    const w = mount(ReviewMenu);
    await flushPromises();
    expect(w.get('[data-cy="mastery-text-course"]').text()).toBe('2 of 4 mastered');
    expect(w.get('[data-cy="mastery-text-u0_l0"]').text()).toBe('2 of 2 mastered');
  });
});
