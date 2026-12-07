import { existsSync, readFileSync, readdirSync } from 'fs';
import { load } from 'js-yaml';
import { afterAll, describe, expect, it } from 'vitest';
import { process } from '../../main/course/courseFileProcessor';
import { JsonProcessor } from '../../main/course/courseData/jsonProcessor';
import type { Course, SlideInterface } from '../../main/course/index';

import { REPORT_ONLY, failing, textReport, validateCourse, type Finding } from '../../main/course/validate';

// Every shipped course is validated (PRD-022). Eight courses once failed to load
// on main without anything noticing. `yarn validate:courses` prints the report.
const COURSES_DIR = 'src/courses';
const courses = readdirSync(COURSES_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(`${COURSES_DIR}/${d.name}/course.yml`))
  .map((d) => d.name);

function validate(name: string): Finding[] {
  const text = readFileSync(`${COURSES_DIR}/${name}/course.yml`, 'utf8');
  // Processing mutates the course, so it gets its own parsed copy.
  const slides = process(load(text) as Course, new JsonProcessor(), new Array<SlideInterface>());
  expect(slides.length).toBeGreaterThan(0);
  return validateCourse({
    course: name,
    data: load(text),
    processed: slides.map((s) => s.txt),
    fileExists: (p) => existsSync(p),
  });
}

describe('every shipped course passes validation', () => {
  const all: Finding[] = [];
  afterAll(() => {
    if (globalThis.process.env.VALIDATE_REPORT) globalThis.process.stdout.write(`${textReport(all)}\n`);
  });
  it('finds the courses', () => {
    expect(courses.length).toBeGreaterThan(20);
  });
  // nclex-rn alone has thousands of slides, so allow it time on a busy machine.
  it.each(courses)('%s', { timeout: 60_000 }, (name) => {
    const findings = validate(name);
    all.push(...findings);
    expect(textReport(failing(findings, REPORT_ONLY))).toBe('No findings.');
    // A course listed as report-only must still have that finding.
    for (const [rule, listed] of Object.entries(REPORT_ONLY))
      if (listed.includes(name)) expect(findings.map((f) => f.rule)).toContain(rule);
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
