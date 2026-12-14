// Choosing a unit (PRD-026): where it goes, and that nothing is removed unasked.
import { load } from 'js-yaml';
import { beforeEach, describe, expect, it } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createI18n } from 'vue-i18n';
import UnitList from '../../../vue/components/units/UnitList.vue';
import messages from '../../../i18n';
import { useSlideStore } from '../../../vue/stores/slideStore';
import { CourseFile } from '../../main/course/courseData/courseFile';
import type { Course } from '../../main/course/courseData/course';
import { ProcessJson } from '../../main/course/courseData/processJson';
import { SaveData } from '../../main/dataaccess/saveData/saveData';
import { Json } from '../../main/dataaccess/saveData/saveFile';
import { COURSE_NAME } from '../../main/dataaccess/webstorage/webStorage';

const course = load(`
name: two units
units:
- name: first
  lessons: [{name: l, modules: [{name: m1, inst: [{type: info, txt: one}]}]}]
- name: second
  lessons: [{name: l2, modules: [{name: m2, inst: [{type: info, txt: two}]}]}]
`) as Course;

const list = (locale = 'en-US') => {
  const pinia = createPinia();
  setActivePinia(pinia);
  const i18n = createI18n({ legacy: false, locale, fallbackLocale: 'en-US', messages });
  return mount(UnitList, { global: { plugins: [pinia, i18n] } });
};
const finishUnit = async (unit: number) => {
  const range = Json.sections().find((s) => s.path.join('.') === String(unit))!;
  for (const slide of Json.get().slice(range.start, range.end)) await SaveData.set(slide.txt, '', true);
};
const saved = () => SaveData.getSaved().map((s) => s.txt);

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  COURSE_NAME.set('units');
  CourseFile.set(course);
  const { slides, sections } = ProcessJson.processWithSections(course);
  Json.set(slides, sections);
});

describe('UnitList', () => {
  it('names each unit with how much is finished', async () => {
    await finishUnit(0);
    const w = list();
    expect(w.find('[data-cy="unit-0"]').text()).toContain('first');
    expect(w.find('[data-cy="unit-0"]').text()).toContain('Finished');
    expect(w.find('[data-cy="unit-1"]').text()).toContain('0 of 4');
  });

  it('is translated', () => expect(list('zh-CN').find('h2').text()).toBe('单元'));

  it('goes to the start of a new unit', async () => {
    const w = list();
    await w.find('[data-cy="unit-1"]').trigger('click');
    await flushPromises();
    expect(useSlideStore().currentSlide?.txt).toBe('Unit 2:<br>second');
    expect(useSlideStore().jumps).toBe(1);
    expect(w.emitted('chosen')).toBeTruthy();
    expect(saved()).toEqual([]);
  });

  it('goes to the first unfinished slide of a unit partly done', async () => {
    await SaveData.set('Unit 2:<br>second', '', true);
    await list().find('[data-cy="unit-1"]').trigger('click');
    await flushPromises();
    expect(useSlideStore().currentSlide?.txt).toBe('Lesson 1:<br>l2');
  });

  it('asks before restarting a finished unit, and cancel removes nothing', async () => {
    await finishUnit(0);
    const before = saved();
    const w = list();
    await w.find('[data-cy="unit-0"]').trigger('click');
    expect(w.find('[data-cy="unit-confirm"]').exists()).toBe(true);
    await w.find('[data-cy="unit-cancel"]').trigger('click');
    expect(w.find('[data-cy="unit-confirm"]').exists()).toBe(false);
    expect(saved()).toEqual(before);
  });

  it('restarts only that unit once confirmed', async () => {
    await finishUnit(1);
    const later = saved();
    await finishUnit(0);
    const w = list();
    await w.find('[data-cy="unit-0"]').trigger('click');
    await w.find('[data-cy="unit-restart"]').trigger('click');
    await flushPromises();
    expect(saved()).toEqual(later);
    expect(useSlideStore().currentSlide?.txt).toBe('Unit 1:<br>first');
  });
});
