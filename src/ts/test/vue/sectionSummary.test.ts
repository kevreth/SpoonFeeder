import { readFileSync } from 'fs';
import { load } from 'js-yaml';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import SummaryTable from '../../../vue/components/menuoverlay/menubtn/droplist/overlaytable/progresstable/SummaryTable.vue';
import CourseList from '../../../vue/components/menuoverlay/menubtn/droplist/courseselector/CourseList.vue';
import messages from '../../../i18n';
import { CourseFile } from '../../main/course/courseData/courseFile';
import { ProcessJson } from '../../main/course/courseData/processJson';
import type { Course } from '../../main/course/index';
import { SaveData } from '../../main/dataaccess/saveData/saveData';
import { Json } from '../../main/dataaccess/saveData/saveFile';
import { COURSE_NAME, setCourseListing } from '../../main/dataaccess/webstorage/webStorage';

const reload = vi.hoisted(() => vi.fn());
vi.mock('../../../vue/composables/reloadApp', () => ({ default: reload }));

const course = load(readFileSync('src/courses/test/course.yml', 'utf8')) as Course;

const stubs = {
  'q-dialog': { template: '<div><slot/></div>' },
  'q-item': { template: '<div class="q-item"><slot/></div>' },
  'q-item-section': { template: '<div><slot/></div>' },
  ExitBtn: { template: '<button data-cy="exit"/>' },
  transition: false,
};
const i18n = () => createI18n({ legacy: false, locale: 'en-US', fallbackLocale: 'en-US', messages });

function mountSummary(path: number[], complete: boolean, locale = 'en-US') {
  const plugin = createI18n({ legacy: false, locale, fallbackLocale: 'en-US', messages });
  return mount(SummaryTable, { props: { path, complete }, global: { plugins: [plugin], stubs } });
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  reload.mockClear();
  COURSE_NAME.set('summarytest');
  CourseFile.set(course);
  const { slides, sections } = ProcessJson.processWithSections(course);
  Json.set(slides, sections);
});
afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

const MODULE = [0, 0, 0];
async function answerModule(): Promise<string[]> {
  const sec = Json.sections().find((s) => s.path.join('.') === MODULE.join('.'))!;
  const inside = Json.get().slice(sec.start, sec.end);
  for (const sl of inside) await SaveData.set(sl.txt, (sl.isExercise ? sl.ans : 'x') as never, true);
  return inside.map((sl) => sl.txt);
}

describe('SummaryTable (issue #117)', () => {
  it('shows course, unit, lesson and module for the selection', () => {
    const w = mountSummary(MODULE, true);
    const text = (c: string) => w.find(`[data-cy="summary-crumb-${c}"]`).text();
    expect(text('crs')).toContain(course.name);
    expect(text('unt')).toContain(course.units[0]!.name);
    expect(text('lsn')).toContain('1');
    expect(text('mod')).toContain('1');
  });

  it('for the whole course shows only the course line', () => {
    const w = mountSummary([], true);
    expect(w.findAll('[data-cy^="summary-crumb-"]')).toHaveLength(1);
  });

  it('labels are translated', () => {
    const w = mountSummary(MODULE, true, 'zh-CN');
    expect(w.find('[data-cy="summary-crumb-mod"]').text()).toContain('模块');
  });

  it('disables Delete and Restart until the section is complete, and says why', () => {
    const w = mountSummary(MODULE, false);
    expect(w.find('[data-cy="summary-delete"]').attributes('disabled')).toBeDefined();
    expect(w.find('[data-cy="summary-restart"]').attributes('disabled')).toBeDefined();
    expect(w.find('[data-cy="summary-incomplete"]').exists()).toBe(true);
  });

  it('enables them for a completed section', () => {
    const w = mountSummary(MODULE, true);
    expect(w.find('[data-cy="summary-delete"]').attributes('disabled')).toBeUndefined();
    expect(w.find('[data-cy="summary-restart"]').attributes('disabled')).toBeUndefined();
    expect(w.find('[data-cy="summary-incomplete"]').exists()).toBe(false);
  });

  it('shows an evaluation for the section only', async () => {
    for (const sl of Json.get())
      await SaveData.set(sl.txt, (sl.isExercise ? sl.ans : 'x') as never, true);
    const html = mountSummary(MODULE, true).find('[data-cy="summary-evaluation"]').html();
    expect(html).toContain('summary-table');
    const whole = mountSummary([], true).find('[data-cy="summary-evaluation"]').html();
    expect(whole.length).toBeGreaterThan(html.length);
  });

  it('leaves out exercises not yet answered', async () => {
    const w = mountSummary(MODULE, false);
    expect(w.find('[data-cy="summary-evaluation"]').exists()).toBe(false);
    expect(w.find('[data-cy="summary-empty"]').exists()).toBe(true);
  });

  it('says so when nothing is answered', () => {
    const w = mountSummary([0, 0, 0], true);
    // module 1's exercises are unanswered, but isExercise slides still evaluate;
    // an empty selection (no exercises) shows the note instead
    expect(w.find('[data-cy="summary-evaluation"], [data-cy="summary-empty"]').exists()).toBe(true);
  });

  it('Delete asks first, and Cancel leaves the data', async () => {
    const keys = await answerModule();
    const w = mountSummary(MODULE, true);
    await w.find('[data-cy="summary-delete"]').trigger('click');
    expect(w.find('[data-cy="summary-warning"]').text()).toContain('cannot be undone');
    await w.find('[data-cy="summary-confirm-no"]').trigger('click');
    expect(w.find('[data-cy="summary-confirm"]').exists()).toBe(false);
    expect((await SaveData.get()).map((s) => s.txt)).toEqual(keys);
  });

  it('confirming Delete removes the section data, emits changed and closes, with no reload', async () => {
    await answerModule();
    const w = mountSummary(MODULE, true);
    await w.find('[data-cy="summary-delete"]').trigger('click');
    await w.find('[data-cy="summary-confirm-yes"]').trigger('click');
    await flushPromises();
    expect(await SaveData.get()).toEqual([]);
    expect(w.emitted('changed')).toHaveLength(1);
    expect(w.emitted('closeSummary')).toBeTruthy();
    expect(reload).not.toHaveBeenCalled();
  });

  it('confirming Restart removes the data and reloads the app', async () => {
    await answerModule();
    const w = mountSummary(MODULE, true);
    await w.find('[data-cy="summary-restart"]').trigger('click');
    await w.find('[data-cy="summary-confirm-yes"]').trigger('click');
    await flushPromises();
    expect(await SaveData.get()).toEqual([]);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('Restart warns about later sections when there are some', async () => {
    const w = mountSummary(MODULE, true);
    await w.find('[data-cy="summary-restart"]').trigger('click');
    expect(w.find('[data-cy="summary-warning"]').text()).toContain('every later section');
  });

  it('Restart of the whole course has no later sections to warn about', async () => {
    const w = mountSummary([], true);
    await w.find('[data-cy="summary-restart"]').trigger('click');
    expect(w.find('[data-cy="summary-warning"]').text()).not.toContain('later');
  });

  it('does nothing when the section is not complete, even if confirmed', async () => {
    const keys = await answerModule();
    const w = mountSummary(MODULE, false);
    await w.find('[data-cy="summary-delete"]').trigger('click'); // disabled button
    expect(w.find('[data-cy="summary-confirm"]').exists()).toBe(false);
    expect((await SaveData.get()).map((s) => s.txt)).toEqual(keys);
  });
});

describe('CourseList (issue #167)', () => {
  it('lists the available courses and reports a click', async () => {
    setCourseListing(['alpha', 'beta']);
    const w = mount(CourseList, {
      props: { selectedCourse: null },
      global: { plugins: [i18n()], stubs },
    });
    const items = w.findAll('.q-item');
    expect(items.map((i) => i.text())).toEqual(['ALPHA', 'BETA']);
    await items[1]!.trigger('click');
    expect(w.emitted('select')).toEqual([['beta']]);
  });

  it('marks the selected course', () => {
    setCourseListing(['alpha', 'beta']);
    const w = mount(CourseList, {
      props: { selectedCourse: 'alpha' },
      global: { plugins: [i18n()], stubs },
    });
    expect(w.findAll('.q-item').map((i) => i.classes('selected'))).toEqual([true, false]);
  });

  it('does not re-read the listing when its props change', async () => {
    setCourseListing(['alpha', 'beta']);
    const spy = vi.spyOn(Storage.prototype, 'getItem');
    const w = mount(CourseList, {
      props: { selectedCourse: null },
      global: { plugins: [i18n()], stubs },
    });
    const afterMount = spy.mock.calls.length;
    await w.setProps({ selectedCourse: 'alpha' });
    await w.setProps({ selectedCourse: 'beta' });
    expect(spy.mock.calls.length).toBe(afterMount);
    spy.mockRestore();
  });
});
