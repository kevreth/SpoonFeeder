import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import StagePlayer from '../../../vue/components/stage/StagePlayer.vue';
import { CourseFile } from '../../main/course/courseData/courseFile';
import { COURSE_NAME } from '../../main/dataaccess/webstorage/webStorage';

function setup(width: number) {
  COURSE_NAME.set('history');
  CourseFile.set({ stages: { timeline: 'stage.timeline.ts' } } as never);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
}

const shown = (w: ReturnType<typeof mount>) =>
  (w.find('[data-cy="stage"]').element as HTMLElement).style.display !== 'none';

async function settle() {
  await flushPromises();
  await new Promise((r) => setTimeout(r, 20));
  await flushPromises();
}

describe('StagePlayer', () => {
  afterEach(() => vi.restoreAllMocks());

  it('shows a hidden-from-readers canvas for a stage slide and hides it without one', async () => {
    setup(900);
    const w = mount(StagePlayer, { props: { stageRef: 'timeline/intro', slideKey: 'a' } });
    await vi.waitFor(() => expect(shown(w)).toBe(true));
    expect(w.find('canvas').attributes('aria-hidden')).toBe('true');
    await w.setProps({ stageRef: 'timeline/units', slideKey: 'b', restored: true });
    await settle();
    expect(shown(w)).toBe(true);
    await w.setProps({ stageRef: undefined, slideKey: 'Lesson 2:' });
    await settle();
    expect(shown(w)).toBe(false);
    w.unmount();
  });

  it('stays hidden on a narrow screen, an unknown stage and an unknown state', async () => {
    setup(360);
    const w = mount(StagePlayer, { props: { stageRef: 'timeline/intro', slideKey: 'a' } });
    await settle();
    expect(shown(w)).toBe(false);
    await w.setProps({ stageRef: 'nope/intro', slideKey: 'b' });
    await settle();
    expect(shown(w)).toBe(false);
    await w.setProps({ stageRef: 'timeline/nope', slideKey: 'c' });
    await settle();
    expect(shown(w)).toBe(false);
    w.unmount();
  });
});
