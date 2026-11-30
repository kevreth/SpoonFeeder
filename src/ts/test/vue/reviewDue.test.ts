import { describe, it, expect, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { Course, Unit, Lesson, Module } from '../../main/course/courseData/course';
import { CourseFile } from '../../main/course/courseData/courseFile';
import { COURSE_NAME } from '../../main/dataaccess/webstorage/webStorage';
import { buildBoundaryMap } from '../../main/review/reviewExtractor';
import { setHighestReachedIndex } from '../../main/review/reviewStorage';
import ReviewMenu from '../../../vue/components/review/ReviewMenu.vue';
import MenuBtn from '../../../vue/components/menuoverlay/MenuBtn.vue';
import { dueCount, reviewLaunchPending, reviewMenuOpen } from '../../../vue/composables/reviewMenuState';
import type { SlideInterface } from '../../main/slide/slideInterface';

const COURSE = 'cmp-course';
const DAY = 86_400_000;

const raw = (txt: string) =>
  ({ type: 'mc', txt, ans: 'a', o: ['a', 'b'], isExercise: true, list: {}, set: [] }) as unknown as SlideInterface;

function setup(dueDates: Record<string, number>, complete: boolean): void {
  const course = new Course();
  const unit = new Unit();
  const lesson = new Lesson();
  const mod = new Module();
  mod.name = 'm';
  mod.inst = [];
  mod.exercises = Object.keys(dueDates).map(raw);
  lesson.modules = [mod];
  unit.lessons = [lesson];
  course.units = [unit];
  CourseFile.set(course);
  COURSE_NAME.set(COURSE);
  const data = Object.fromEntries(
    Object.entries(dueDates).map(([k, due]) => [k, { key: k, box: 1, streak: 1, lastSeen: 1, due }]),
  );
  localStorage.setItem(`srs_${COURSE}`, JSON.stringify({ version: 1, data }));
  if (complete) {
    const b = buildBoundaryMap(course).find((x) => x.scopeType === 'lesson')!;
    setHighestReachedIndex(b.slideIndex, COURSE);
  }
}

describe('ReviewMenu Due entry', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    reviewLaunchPending.value = null;
    reviewMenuOpen.value = true;
  });

  it('shows the count and launches a due review when items are ready', async () => {
    setup({ A: 2, B: 3 }, true);
    const w = mount(ReviewMenu);
    await flushPromises();
    const btn = w.get('[data-cy="review-launch-due"]');
    expect(btn.text()).toContain('Due (2)');
    expect(btn.attributes('disabled')).toBeUndefined();
    await btn.trigger('click');
    expect(reviewLaunchPending.value?.boundary.scopeType).toBe('due');
    expect(reviewMenuOpen.value).toBe(false);
  });

  it('is disabled with the next due date when nothing is ready', async () => {
    setup({ A: Date.now() + 3 * DAY }, true);
    const w = mount(ReviewMenu);
    await flushPromises();
    expect(w.get('[data-cy="review-launch-due"]').attributes('disabled')).toBeDefined();
    expect(w.get('[data-cy="review-due-next"]').text()).toContain('Next up');
  });

  it('counts nothing from locked scopes', async () => {
    setup({ A: 2 }, false);
    const w = mount(ReviewMenu);
    await flushPromises();
    expect(w.get('[data-cy="review-launch-due"]').attributes('disabled')).toBeDefined();
  });

  it('uses encouraging copy, never "overdue"', async () => {
    setup({ A: 2 }, true);
    const w = mount(ReviewMenu);
    await flushPromises();
    expect(w.text()).toContain('Ready for another look');
    expect(w.text().toLowerCase()).not.toContain('overdue');
  });
});

describe('due-count badge on the menu button', () => {
  const stubs = {
    'q-btn': { template: '<button><slot /></button>' },
    'q-badge': { template: '<span data-cy="due-badge-menu"><slot /></span>' },
    DropList: true,
  };
  it('appears only when items are due', async () => {
    dueCount.value = 0;
    const w = mount(MenuBtn, { global: { stubs } });
    expect(w.find('[data-cy="due-badge-menu"]').exists()).toBe(false);
    dueCount.value = 3;
    await flushPromises();
    expect(w.get('[data-cy="due-badge-menu"]').text()).toBe('3');
    dueCount.value = 0;
  });
});
