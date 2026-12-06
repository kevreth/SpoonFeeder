import { existsSync, readFileSync, readdirSync } from 'fs';
import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import { process } from '../../main/course/courseFileProcessor';
import { JsonProcessor } from '../../main/course/courseData/jsonProcessor';
import type { Course, SlideInterface } from '../../main/course/index';

// Every shipped course.yml must parse as YAML and process into slides. Eight
// courses once failed this on main without anything noticing.
const COURSES_DIR = 'src/courses';
const courses = readdirSync(COURSES_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(`${COURSES_DIR}/${d.name}/course.yml`))
  .map((d) => d.name);

describe('every course.yml parses and processes', () => {
  it('finds the courses', () => {
    expect(courses.length).toBeGreaterThan(20);
  });
  // nclex-rn alone has thousands of slides, so allow it time on a busy machine.
  it.each(courses)('%s', { timeout: 60_000 }, (name) => {
    const data = load(readFileSync(`${COURSES_DIR}/${name}/course.yml`, 'utf8')) as Course;
    const slides = process(data, new JsonProcessor(), new Array<SlideInterface>());
    expect(slides.length).toBeGreaterThan(0);
  });
});

describe('outline courses with empty divisions', () => {
  const mod = (extra: object) => ({ name: 'm', ...extra });
  const run = (c: unknown) =>
    process(c as Course, new JsonProcessor(), new Array<SlideInterface>());
  it('skips null or missing lessons, modules, inst and exercises', () => {
    const slides = run({
      name: 'c',
      units: [
        { name: 'u1', lessons: null },
        { name: 'u2', lessons: [{ name: 'l', modules: null }, { name: 'l2' }] },
        {
          name: 'u3',
          lessons: [
            { name: 'l', modules: [mod({ inst: null, exercises: null }), mod({})] },
          ],
        },
      ],
    });
    expect(slides.length).toBeGreaterThan(0);
  });
});
