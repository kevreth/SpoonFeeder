import { readFileSync } from 'fs';
import { load } from 'js-yaml';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ProcessJson } from '../../main/course/courseData/processJson';
import { Score } from '../../main/course/score/score';
import type { Course, ISummaryLine } from '../../main/course/index';
import {
  findSection,
  isSectionComplete,
  ownedKeys,
  sectionCrumbs,
  sectionSlides,
} from '../../main/course/section/sectionData';
import { deleteSection, restartSection } from '../../main/course/section/sectionActions';
import { SaveData } from '../../main/dataaccess/saveData/saveData';
import { Json } from '../../main/dataaccess/saveData/saveFile';
import { COURSE_NAME } from '../../main/dataaccess/webstorage/webStorage';
import { getQuizState } from '../../main/quiz/stateActionDispatcher';
import type { SectionRange, SlideInterface } from '../../main/slide/slideInterface';

const course = load(readFileSync('src/courses/test/course.yml', 'utf8')) as Course;

function mk(txt: string): SlideInterface {
  return { txt, res: 'r', cont: true, isExercise: true } as unknown as SlideInterface;
}

describe('section ranges recorded by JsonProcessor', () => {
  const { slides, sections } = ProcessJson.processWithSections(course);

  it('records the course, every unit, lesson and module', () => {
    const units = course.units.length;
    const lessons = course.units.reduce((n, u) => n + (u.lessons ?? []).length, 0);
    const modules = course.units.reduce(
      (n, u) => n + (u.lessons ?? []).reduce((m, l) => m + (l.modules ?? []).length, 0),
      0,
    );
    expect(sections).toHaveLength(1 + units + lessons + modules);
  });

  it('the course covers every slide', () => {
    expect(findSection(sections, [])).toEqual({ path: [], start: 0, end: slides.length });
  });

  it('a unit starts at its title slide and holds its lessons', () => {
    const unit = findSection(sections, [0])!;
    expect(slides[unit.start]!.txt).toMatch(/^Unit 1:/);
    const lesson = findSection(sections, [0, 0])!;
    expect(lesson.start).toBeGreaterThan(unit.start);
    expect(lesson.end).toBeLessThanOrEqual(unit.end);
    expect(slides[lesson.start]!.txt).toMatch(/^Lesson 1:/);
  });

  it('sibling modules are adjacent and do not overlap', () => {
    const mod = (n: string) => ({ name: n, inst: [{ type: 'info', txt: `${n} text` }], exercises: [] });
    const c = {
      name: 'C',
      units: [{ name: 'U', lessons: [{ name: 'L', modules: [mod('A'), mod('B')] }] }],
    } as unknown as Course;
    const r = ProcessJson.processWithSections(c);
    const a = findSection(r.sections, [0, 0, 0])!;
    const b = findSection(r.sections, [0, 0, 1])!;
    expect(a.end).toBe(b.start);
    expect(r.slides[a.start]!.txt).toBe('Module 1:<br>A');
    expect(r.slides[b.start]!.txt).toBe('Module 2:<br>B');
    expect(b.end - b.start).toBe(2); // title + one info slide
  });

  it('a second course run on the same processor starts fresh', () => {
    const again = ProcessJson.processWithSections(course);
    expect(again.sections).toHaveLength(sections.length);
  });

  it('score lines carry the same paths as the ranges', () => {
    const lines: ISummaryLine[] = [];
    const walk = (l: ISummaryLine) => {
      lines.push(l);
      (l.children ?? []).forEach(walk);
    };
    Score.summary(course).forEach(walk);
    const rangeKeys = sections.map((s) => s.path.join('.')).sort();
    const lineKeys = lines.map((l) => l.path.join('.')).sort();
    expect(lineKeys).toEqual(rangeKeys);
  });
});

describe('sectionData', () => {
  describe('isSectionComplete', () => {
    const all = ['a', 'b', 'c', 'd'].map(mk);
    const range: SectionRange = { path: [0], start: 1, end: 3 }; // b, c
    const save = (txt: string, cont = true) => ({ txt, cont });

    it('is false without a range or with an empty one', () => {
      expect(isSectionComplete(all, undefined, [save('b'), save('c')])).toBe(false);
      expect(isSectionComplete(all, { path: [], start: 2, end: 2 }, [])).toBe(false);
    });
    it('is false while any slide in it has no record', () => {
      expect(isSectionComplete(all, range, [save('b')])).toBe(false);
      expect(isSectionComplete(all, range, [])).toBe(false);
    });
    it('is false when the last slide is answered but not continued past', () => {
      expect(isSectionComplete(all, range, [save('b'), save('c', false)])).toBe(false);
    });
    it('is true once every slide is saved and the last was continued', () => {
      expect(isSectionComplete(all, range, [save('b'), save('c')])).toBe(true);
    });
    it('ignores records outside the section', () => {
      expect(isSectionComplete(all, range, [save('a'), save('d')])).toBe(false);
      expect(isSectionComplete(all, range, [save('a'), save('b'), save('c')])).toBe(true);
    });
  });

  it('sectionCrumbs walks course, unit, lesson and module with 1-based numbers', () => {
    const u = course.units[0]!;
    const l = u.lessons[0]!;
    const m = l.modules[0]!;
    expect(sectionCrumbs(course, [])).toEqual([{ label: 'CRS', name: course.name }]);
    expect(sectionCrumbs(course, [0, 0, 0])).toEqual([
      { label: 'CRS', name: course.name },
      { label: 'UNT', n: 1, name: u.name },
      { label: 'LSN', n: 1, name: l.name },
      { label: 'MOD', n: 1, name: m.name },
    ]);
  });

  it('sectionCrumbs stops at a path that leaves the course', () => {
    expect(sectionCrumbs(course, [99])).toHaveLength(1);
  });

  const slides = ['a', 'b', 'c', 'd', 'e'].map(mk);
  const range: SectionRange = { path: [0], start: 1, end: 3 }; // b, c

  it('sectionSlides slices the range', () => {
    expect(sectionSlides(slides, range).map((s) => s.txt)).toEqual(['b', 'c']);
  });

  it('ownedKeys section scope is the range', () => {
    expect([...ownedKeys(slides, range, 'section')]).toEqual(['b', 'c']);
  });

  it('ownedKeys onward scope is the range and everything after', () => {
    expect([...ownedKeys(slides, range, 'onward')].sort()).toEqual(['b', 'c', 'd', 'e']);
  });

  it('a key shared with a slide outside is not owned (title is the save key)', () => {
    const shared = ['a', 'b', 'c', 'b', 'e'].map(mk);
    expect([...ownedKeys(shared, range, 'section')]).toEqual(['c']);
    // onward: b also appears before the section? no, a,b... start=1 so 'a' only is kept
    expect([...ownedKeys(shared, range, 'onward')].sort()).toEqual(['b', 'c', 'e']);
    const before = ['b', 'b', 'c', 'd', 'e'].map(mk);
    expect([...ownedKeys(before, range, 'onward')].sort()).toEqual(['c', 'd', 'e']);
  });

  it('empty txt is never owned', () => {
    expect([...ownedKeys(['', 'x'].map(mk), { path: [], start: 0, end: 2 }, 'section')]).toEqual(['x']);
  });
});

describe('deleteSection and restartSection', () => {
  const texts = ['a', 'b', 'c', 'd', 'e'];
  const range: SectionRange = { path: [0], start: 1, end: 3 };
  let slides: SlideInterface[];

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    COURSE_NAME.set('sectest');
    slides = texts.map(mk);
    Json.set(slides, [range]);
    for (const t of texts) await SaveData.set(t, `ans-${t}`, true);
  });
  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  const saved = async () => (await SaveData.get()).map((s) => s.txt);

  it('delete removes only that section and keeps order', async () => {
    await deleteSection(slides, range);
    expect(await saved()).toEqual(['a', 'd', 'e']);
  });

  it('delete clears the in-memory answers of those slides only', async () => {
    await deleteSection(slides, range);
    expect(slides.map((s) => s.res)).toEqual(['r', '', '', 'r', 'r']);
    expect(slides.map((s) => s.cont)).toEqual([true, false, false, true, true]);
  });

  it('restart removes the section and everything after, so the course resumes there', async () => {
    await restartSection(slides, range);
    expect(await saved()).toEqual(['a']);
  });

  it('restart of the first section leaves nothing, which begins the course', async () => {
    await restartSection(slides, { path: [], start: 0, end: 5 });
    expect(await saved()).toEqual([]);
    expect(getQuizState(slides, await SaveData.get(), true)).toBe('BEGIN');
  });

  it('getSaved reads the records synchronously, in order, and is empty with no course', async () => {
    expect(SaveData.getSaved().map((x) => x.txt)).toEqual(texts);
    COURSE_NAME.remove();
    expect(SaveData.getSaved()).toEqual([]);
  });

  it('other courses are untouched', async () => {
    COURSE_NAME.set('other');
    await SaveData.set('a', 'x', true);
    COURSE_NAME.set('sectest');
    await deleteSection(slides, range);
    COURSE_NAME.set('other');
    expect(await saved()).toEqual(['a']);
  });

  it('deleting something never saved is harmless', async () => {
    localStorage.clear();
    COURSE_NAME.set('sectest');
    await expect(deleteSection(slides, range)).resolves.toBeUndefined();
    expect(await saved()).toEqual([]);
  });
});

describe('a finished course with a deleted middle section still ends', () => {
  it('is END when the last slide was the last answer, though saves < slides', () => {
    const slides = ['a', 'b', 'c'].map(mk);
    const saves = [new SaveData('a', '', 't', true), new SaveData('c', '', 't', true)];
    expect(getQuizState(slides, saves, true)).toBe('END');
  });

  it('is not END when the last answer is an earlier slide', () => {
    const slides = ['a', 'b', 'c'].map(mk);
    const saves = [new SaveData('a', '', 't', true)];
    expect(getQuizState(slides, saves, true)).toBe('NEXT');
  });

  it('is not END if the last slide is saved but not yet continued', () => {
    const slides = ['a', 'b', 'c'].map(mk);
    const saves = [new SaveData('a', '', 't', true), new SaveData('c', '', 't', false)];
    expect(getQuizState(slides, saves, true)).toBe('DECORATE');
  });
});
