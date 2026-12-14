// Saved data written by the build before unit selection (PRD-026). Each state
// must resume where it did then, and loading must not rewrite the answers.
import { readFileSync } from 'fs';
import { load } from 'js-yaml';
import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { ProcessJson } from '../../main/course/courseData/processJson';
import type { Course } from '../../main/course/courseData/course';
import { Json } from '../../main/dataaccess/saveData/saveFile';
import { COURSE_NAME } from '../../main/dataaccess/webstorage/webStorage';
import { showSlides } from '../../main/quiz/slideDispatcher';
import { useSlideStore } from '../../../vue/stores/slideStore';

const fixture = (name: string) =>
  JSON.parse(readFileSync(`src/ts/test/support/saves/${name}.json`, 'utf8')) as Record<string, string>;

beforeEach(() => {
  setActivePinia(createPinia());
  localStorage.clear();
  sessionStorage.clear();
  COURSE_NAME.set('test'); // image paths in slide text use it
  const course = load(readFileSync('src/courses/test/course.yml', 'utf8')) as Course;
  const { slides, sections } = ProcessJson.processWithSections(course);
  Json.set(slides, sections);
});

describe('saved data from the previous build', () => {
  it.each([
    ['fresh', 'course 1', true],
    ['mid-lesson', 'no', false],
    ['answered-not-continued', 'no', true],
    ['after-lesson-review', 'Module 1:<br>module 2', true],
    ['after-delete', 'Module 1:<br>module 2', true],
    ['after-restart', 'Lesson 1:<br>lesson 1', true],
  ])('%s resumes on the same slide', async (name, txt, restored) => {
    const data = fixture(name);
    Object.entries(data).forEach(([k, v]) => localStorage.setItem(k, v));
    await showSlides(document);
    const store = useSlideStore();
    expect(store.currentSlide?.txt).toBe(txt);
    expect(store.restored).toBe(restored);
    expect(localStorage.getItem('test')).toBe(data.test);
  });

  it('finished is still finished', async () => {
    const data = fixture('finished');
    Object.entries(data).forEach(([k, v]) => localStorage.setItem(k, v));
    await showSlides(document);
    expect(useSlideStore().quizComplete).toBe(true);
    expect(localStorage.getItem('test')).toBe(data.test);
  });
});
