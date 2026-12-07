import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { defineComponent, h } from 'vue';

// Stand-in exercise: a button that emits `continue`, as a real exercise does after answering.
vi.mock('../../../vue/components/exercise/exerciseComponents', () => ({
  EXERCISE_COMPONENTS: {
    mc: defineComponent({
      emits: ['continue'],
      render() {
        return h('button', { 'data-cy': 'stub-continue', onClick: () => this.$emit('continue') }, 'go');
      },
    }),
  },
}));

import ReviewSession from '../../../vue/components/review/ReviewSession.vue';
import ReviewResumePrompt from '../../../vue/components/review/ReviewResumePrompt.vue';
import { COURSE_NAME } from '../../main/dataaccess/webstorage/webStorage';
import { getDraftState, getSchedule } from '../../main/review/reviewStorage';
import { getInstance } from '../../main/slidetype/misc/slideFactory';
import { DUE_BOUNDARY } from '../../main/review/reviewTypes';
import type { SlideInterface } from '../../main/slide/slideInterface';
import type { AnswerType } from '../../main/slide/slideInterface';

const COURSE = 'resume-course';

function slide(txt: string): SlideInterface {
  const s = getInstance('mc');
  s.setProperties({ type: 'mc', txt, ans: 'a', o: ['a', 'b'], isExercise: true, list: {}, set: [] } as unknown as SlideInterface);
  s.setRes('a' as AnswerType);
  return s;
}

const boundary = { ...DUE_BOUNDARY };

// ReviewSession renders a Quasar q-icon; Quasar is not installed in these tests, so stub it
// rather than let Vue warn about an unresolved component on every render.
const global = {
  stubs: { 'q-icon': true, NarrationControl: true },
};

describe('ReviewSession draft persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    COURSE_NAME.set(COURSE);
  });

  it('writes a draft on start and after each answered slide', async () => {
    const w = mount(ReviewSession, { props: { slides: [slide('A'), slide('B')], boundary, reviewType: 'focused' }, global });
    await flushPromises();
    expect((await getDraftState(COURSE))?.currentIndex).toBe(0);

    await w.get('[data-cy="stub-continue"]').trigger('click');
    await flushPromises();
    const mid = await getDraftState(COURSE);
    expect(mid?.currentIndex).toBe(1);
    expect(mid?.results).toHaveLength(1);

    await w.get('[data-cy="stub-continue"]').trigger('click');
    await flushPromises();
    // Last slide answered: index past the end so a refresh never re-asks it.
    expect((await getDraftState(COURSE))?.currentIndex).toBe(2);
    expect(w.find('[data-cy="review-summary"]').exists()).toBe(true);
  });

  it('resumes at the next unanswered slide without re-scheduling answered ones', async () => {
    const w = mount(ReviewSession, {
      props: {
        slides: [slide('A'), slide('B'), slide('C')],
        boundary,
        reviewType: 'focused',
        startIndex: 2,
        startResults: [
          { slideTxt: 'A', correct: 1, total: 1 },
          { slideTxt: 'B', correct: 0, total: 1 },
        ],
      },
      global,
    });
    await flushPromises();
    expect(await getSchedule(COURSE)).toEqual({}); // mounting applied nothing
    await w.get('[data-cy="stub-continue"]').trigger('click'); // answers C only
    await flushPromises();
    const sched = await getSchedule(COURSE);
    expect(Object.keys(sched)).toEqual(['C']);
    expect(w.get('[data-cy="review-summary"]').text()).toContain('2 / 3'); // A + C correct
  });

  it('shows the summary immediately when every slide was already answered', async () => {
    const w = mount(ReviewSession, {
      props: {
        slides: [slide('A')], boundary, reviewType: 'focused', startIndex: 1,
        startResults: [{ slideTxt: 'A', correct: 1, total: 1 }],
      },
      global,
    });
    await flushPromises();
    expect(w.get('[data-cy="review-summary"]').text()).toContain('1 / 1');
  });
});

describe('ReviewResumePrompt', () => {
  it('offers resume and discard', async () => {
    const w = mount(ReviewResumePrompt, { props: { label: 'Lesson 2', mode: 'offer' } });
    expect(w.get('[data-cy="review-resume-text"]').text()).toContain('unfinished review of Lesson 2');
    await w.get('[data-cy="review-resume-confirm"]').trigger('click');
    await w.get('[data-cy="review-resume-discard"]').trigger('click');
    expect(w.emitted('resume')).toHaveLength(1);
    expect(w.emitted('discard')).toHaveLength(1);
  });
  it('reports a stale draft neutrally with a single OK', async () => {
    const w = mount(ReviewResumePrompt, { props: { label: 'Lesson 2', mode: 'stale' } });
    expect(w.find('[data-cy="review-resume-confirm"]').exists()).toBe(false);
    expect(w.text()).toContain('could not be restored');
    await w.get('[data-cy="review-resume-ok"]').trigger('click');
    expect(w.emitted('discard')).toHaveLength(1);
  });
});
