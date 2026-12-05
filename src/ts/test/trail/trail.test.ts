import { readFileSync } from 'fs';
import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import { process } from '../../main/course/courseFileProcessor';
import { JsonProcessor } from '../../main/course/courseData/jsonProcessor';
import { ProcessJson } from '../../main/course/courseData/processJson';
import type { Course, SlideInterface } from '../../main/course/index';
import baseline from './titleBaseline.json';

// Course shape: 2 units; unit 1 has 2 lessons (lesson 1 has 2 modules), unit 2 has 1 lesson.
function course(name: string): Course {
  const mod = (n: string) => ({ name: n, inst: [], exercises: [] });
  return {
    name,
    units: [
      {
        name: 'Quadratics',
        lessons: [
          { name: 'Graphing', modules: [mod('Roots'), mod('Vertex')] },
          { name: 'Factoring', modules: [mod('Pairs')] },
        ],
      },
      { name: 'Cubics', lessons: [{ name: 'Curves', modules: [mod('Turning')] }] },
    ],
  } as unknown as Course;
}

const run = (c: Course, p = new JsonProcessor()) =>
  process(c, p, new Array<SlideInterface>());
const trailOf = (s: SlideInterface) => s.trail.map((e) => `${e.label}${e.n ?? ''}:${e.name}`);

describe('title-slide trail (JsonProcessor)', () => {
  const slides = run(course('Algebra I'));
  const by = (txt: string) => slides.find((s) => s.txt === txt)!;

  it('leaves the course title slide without a trail', () => {
    expect(by('Algebra I').trail).toEqual([]);
  });

  it('gives a unit title slide the course line', () => {
    expect(trailOf(by('Unit 1:<br>Quadratics'))).toEqual(['CRS:Algebra I']);
  });

  it('gives a lesson title slide the course and unit lines, with the unit number', () => {
    expect(trailOf(by('Lesson 1:<br>Graphing'))).toEqual(['CRS:Algebra I', 'UNT1:Quadratics']);
  });

  it('gives a module title slide the course, unit and lesson lines with numbers', () => {
    expect(trailOf(by('Module 1:<br>Roots'))).toEqual([
      'CRS:Algebra I',
      'UNT1:Quadratics',
      'LSN1:Graphing',
    ]);
  });

  it('follows the counters into later lessons and units, and resets lower levels', () => {
    expect(trailOf(by('Module 2:<br>Vertex'))).toEqual(['CRS:Algebra I', 'UNT1:Quadratics', 'LSN1:Graphing']);
    expect(trailOf(by('Module 1:<br>Pairs'))).toEqual(['CRS:Algebra I', 'UNT1:Quadratics', 'LSN2:Factoring']);
    // lesson 2 must not carry lesson 1
    expect(trailOf(by('Lesson 2:<br>Factoring'))).toEqual(['CRS:Algebra I', 'UNT1:Quadratics']);
    // unit 2: the previous unit's lesson must not leak into the unit or lesson slides
    expect(trailOf(by('Unit 2:<br>Cubics'))).toEqual(['CRS:Algebra I']);
    expect(trailOf(by('Lesson 1:<br>Curves'))).toEqual(['CRS:Algebra I', 'UNT2:Cubics']);
    expect(trailOf(by('Module 1:<br>Turning'))).toEqual(['CRS:Algebra I', 'UNT2:Cubics', 'LSN1:Curves']);
  });

  it('keeps txt exactly as before the trail existed', () => {
    expect(slides.map((s) => s.txt)).toEqual([
      'Algebra I',
      'Unit 1:<br>Quadratics',
      'Lesson 1:<br>Graphing',
      'Module 1:<br>Roots',
      'Module 2:<br>Vertex',
      'Lesson 2:<br>Factoring',
      'Module 1:<br>Pairs',
      'Unit 2:<br>Cubics',
      'Lesson 1:<br>Curves',
      'Module 1:<br>Turning',
    ]);
  });

  it('carries no state from one course to the next on a reused instance', () => {
    const p = new JsonProcessor();
    run(course('Algebra I'), p);
    const second = run(
      { name: 'Geometry', units: [{ name: 'Lines', lessons: [] }] } as unknown as Course,
      p
    );
    expect(second.map((s) => s.txt)).toEqual(['Geometry', 'Unit 1:<br>Lines']);
    expect(trailOf(second[1]!)).toEqual(['CRS:Geometry']);
    expect(second.every((s) => !JSON.stringify(s.trail).includes('Algebra'))).toBe(true);
  });

  it('does not carry a previous course unit into a course that starts with a lesson-less unit', () => {
    const p = new JsonProcessor();
    run(course('A'), p);
    const only = run({ name: 'B', units: [{ name: 'U', lessons: [{ name: 'L', modules: [{ name: 'M', inst: [], exercises: [] }] }] }] } as unknown as Course, p);
    expect(trailOf(only[3]!)).toEqual(['CRS:B', 'UNT1:U', 'LSN1:L']);
  });

  it('only ever sets a trail on title slides', () => {
    const real = ProcessJson.processJson(
      load(readFileSync('src/courses/test/course.yml', 'utf8')) as Course
    );
    real.filter((s) => !s.immediateConclusion).forEach((s) => expect(s.trail).toEqual([]));
  });
});

describe('title slides are unchanged by the trail (txt is the save key)', () => {
  const names = Object.keys(baseline) as (keyof typeof baseline)[];
  it.each(names)('%s: slide count and title text match the pre-change capture', (name) => {
    const slides = ProcessJson.processJson(
      load(readFileSync(`src/courses/${name}/course.yml`, 'utf8')) as Course
    );
    expect(slides.length).toBe(baseline[name].count);
    expect(slides.filter((s) => s.immediateConclusion).map((s) => s.txt)).toEqual(
      baseline[name].titles
    );
  });
});
