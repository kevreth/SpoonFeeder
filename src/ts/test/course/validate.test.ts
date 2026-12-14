import { readFileSync } from 'fs';
import { loadAll } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import {
  REQUIRED_FIELDS,
  assetRefs,
  collectSlides,
  failing,
  textReport,
  validateCourse,
} from '../../main/course/validate';

const course = (slides: object[], extra: object = {}) => ({
  name: 'C',
  units: [{ name: 'u', lessons: [{ name: 'l', modules: [{ name: 'm', exercises: slides }] }] }],
  ...extra,
});
const run = (data: unknown, processed: string[] | null = [], files: string[] = []) =>
  validateCourse({ course: 'c', data, processed, fileExists: (p) => files.includes(p) });
const rules = (data: unknown, processed?: string[] | null) => run(data, processed).map((f) => f.rule);
const good = { type: 'mc', txt: 'q', o: ['a', 'b'] };

describe('rules', () => {
  it('pass a good course', () => {
    expect(run(course([good, { type: 'bool', txt: 'b', ans: false }]), ['q', 'b'])).toEqual([]);
  });
  it('parse', () => {
    expect(rules('text')).toContain('parse');
    expect(rules({ name: '', units: [] })).toEqual(['parse', 'parse']);
  });
  it('structure', () => {
    expect(rules({ name: 'C', units: [{ lessons: 'x' }] })).toContain('structure');
    expect(rules({ name: 'C', units: ['x'] })).toContain('structure');
    expect(rules({ name: 'C', units: [{ lessons: [{ modules: [{ inst: 'x' }] }] }] })).toContain('structure');
    expect(rules({ name: 'C', units: [{ lessons: null }] })).toEqual([]);
  });
  it('slide-type and required-fields, inside clusters too', () => {
    expect(rules(course([{ type: 'nope', txt: 'x' }]))).toEqual(['slide-type']);
    expect(rules(course([{ type: 'cluster', set: [{ type: 'bool', txt: 'x' }] }]))).toEqual(['required-fields']);
  });
  it('duplicate-txt, once per text, and unprocessable courses', () => {
    expect(rules(course([good]), ['a', 'a', 'a'])).toEqual(['duplicate-txt']);
    expect(rules(course([good]), null)).toEqual(['duplicate-txt']);
  });
  it('answer-in-options', () => {
    expect(rules(course([{ ...good, ans: 'b' }]))).toEqual(['answer-in-options']);
    expect(rules(course([{ ...good, ans: 'a' }]))).toEqual([]);
    expect(rules(course([{ type: 'ma', txt: 'q', o: ['a'], numans: 3 }]))).toEqual(['answer-in-options']);
  });
  it('assets-exist', () => {
    const slide = { type: 'info', txt: 'see svg=bus. html=table' };
    expect(rules(course([slide]))).toEqual(['assets-exist', 'assets-exist']);
    expect(run(course([slide]), [], ['src/courses/c/bus.svg', 'src/courses/c/table.html'])).toEqual([]);
    expect(assetRefs({ img: '<svg/>', map: 'https://x/y.svg' }, 'c')).toEqual([]);
    expect(assetRefs({ img: '/src/a.svg', list: { k: 'svg=z' } }, 'c')).toEqual(['src/a.svg', 'src/courses/c/z.svg']);
  });
  it('finds AsciiDoc image files, relative to the course folder', () => {
    const slide = {
      txt: 'See image::a.svg[A] and image:../shared/b.png[B,100].',
      exp: 'image::https://example.com/x.png[] image::data:x[]',
      o: ['image::c.svg[]'],
    };
    expect(assetRefs(slide, 'c')).toEqual(['src/courses/c/a.svg', 'src/courses/shared/b.png', 'src/courses/c/c.svg']);
  });
  it('reports a missing AsciiDoc image', () => {
    const data = course([{ type: 'info', txt: 'image::gone.svg[Gone]' }]);
    expect(run(data).map((f) => f.message)).toEqual(['missing file src/courses/c/gone.svg']);
  });
  it('stage', () => {
    const info = { type: 'info', txt: 'i', stage: 'a/b' };
    const data = course([info], { stages: { a: 'stage.a.ts' } });
    expect(run(data, [], ['src/courses/c/stage.a.ts'])).toEqual([]);
    expect(rules(data)).toEqual(['stage']);
    expect(rules(course([info]))).toEqual(['stage']);
    expect(rules(course([{ ...info, stage: 'x' }]))).toEqual(['stage']);
    expect(rules(course([{ ...good, stage: 'a/b' }]))).toEqual(['stage']);
  });
  it('child, reading and language course rules', () => {
    const child = { course_type: 'CHILD' };
    expect(rules(course([{ type: 'info', txt: 'svg=bus' }, { type: 'mc', txt: 'q', o: ['svg=bus'] }], child), [])).toEqual(
      ['assets-exist', 'assets-exist'],
    );
    expect(rules(course([{ type: 'bool', txt: 'b', ans: true }], child))).toEqual(['child-types']);
    expect(rules(course([{ type: 'info', txt: 'words' }, good], child))).toEqual(['child-pictures', 'child-pictures']);
    expect(rules(course([{ type: 'sort', ans: ['a'] }], { course_type: 'READING' }))).toEqual(['reading-types']);
    expect(rules(course([good], { course_type: 'LANGUAGE' }))).toEqual(['skill']);
  });
  it('course-type', () => {
    expect(rules(course([good], { course_type: 'KID' }))).toEqual(['course-type']);
    expect(rules(course([good], { narration: { access: 'AUDIO' } }))).toEqual(['course-type']);
  });
});

describe('runner and report', () => {
  const findings = run(course([{ type: 'bool', txt: 'x\ny' }]));
  it('places findings and formats them', () => {
    expect(findings[0]?.path).toEqual([0, 0, 0]);
    expect(textReport(findings)).toBe('c 1.1.1 [required-fields] bool is missing ans — "x y"');
    expect(textReport([])).toBe('No findings.');
  });
  it('report-only courses do not fail', () => {
    expect(failing(findings, {})).toHaveLength(1);
    expect(failing(findings, { 'required-fields': ['c'] })).toEqual([]);
  });
  it('collects nothing from a non-map', () => {
    expect(collectSlides(null)).toEqual([]);
  });
});

describe('template schema agrees with the validator (PRD-022 T-125)', () => {
  const docs = loadAll(readFileSync('src/courses/template/schema.yml', 'utf8')) as Array<Record<string, unknown>>;
  const block = (name: string) =>
    docs.find((d) => d && name in d)?.[name] as Record<string, string>;
  const exercise = block('exercise');
  const types = [...(exercise.type as string).matchAll(/'([^']+)'/g)].map((m) => m[1] as string);

  it('lists only known slide types', () => {
    expect(types.length).toBeGreaterThan(5);
    for (const t of types) expect(Object.keys(REQUIRED_FIELDS)).toContain(t);
  });
  it('declares every required field of those types', () => {
    for (const t of types)
      for (const f of REQUIRED_FIELDS[t] ?? []) expect(Object.keys(exercise)).toContain(f);
  });
});
