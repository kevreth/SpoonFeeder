// What a CDL course owes the learner (CTX-002): told before asked, a reason for
// every answer, questions that stand alone, an overview and varied practice.
import { existsSync, readFileSync, readdirSync } from 'fs';
import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';

interface Slide {
  type: string;
  txt: string;
  exp?: string;
  o?: string[];
  ans?: string | string[];
}
interface Module {
  name: string;
  inst?: Slide[];
  exercises?: Slide[];
}
type Course = { units: { name: string; lessons: { name: string; modules: Module[] }[] }[] };

const built = readdirSync('src/courses').filter((d) => d.startsWith('cdl.') && existsSync(`src/courses/${d}/course.yml`));
const plain = (text: string) =>
  text
    .replace(/image::\S+?\[[^\]]*\]/g, ' ')
    .replace(/[*_]/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
const says = (text: string, answer: string) =>
  new RegExp(`(^|[^a-z0-9.])${plain(answer).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`).test(text);

/** Each question with the teaching text shown before it in its lesson. */
function questions(course: Course) {
  const out: { q: Slide; taught: string; at: string }[] = [];
  for (const unit of course.units)
    for (const lesson of unit.lessons) {
      let taught = '';
      for (const module of lesson.modules) {
        for (const slide of module.inst ?? []) {
          if (slide.type === 'info') taught += ` ${plain(slide.txt)}`;
          else out.push({ q: slide, taught, at: module.name });
        }
        for (const q of module.exercises ?? []) out.push({ q, taught, at: module.name });
      }
    }
  return out;
}

const answersOf = (q: Slide): string[] =>
  q.type === 'mc' ? [q.o![0]!] : q.type === 'gap' || q.type === 'sort' ? (q.ans as string[]) : [];

describe.each(built)('%s', (dir) => {
  const course = load(readFileSync(`src/courses/${dir}/course.yml`, 'utf8')) as Course;
  const all = questions(course);

  it('teaches every answer before asking for it', () => {
    const untaught = all.flatMap(({ q, taught, at }) =>
      answersOf(q)
        .filter((a) => !says(taught, a))
        .map((a) => `${at}: "${a}" for "${q.txt.trim()}"`),
    );
    expect(untaught).toEqual([]);
  });

  it('teaches something in every module that asks', () => {
    const silent = course.units.flatMap((u) =>
      u.lessons.flatMap((l) =>
        l.modules.filter((m) => m.exercises?.length && !m.inst?.some((s) => s.type === 'info')).map((m) => m.name),
      ),
    );
    expect(silent).toEqual([]);
  });

  it('explains every answer', () => {
    expect(all.filter(({ q }) => !q.exp?.trim()).map(({ q }) => q.txt.trim())).toEqual([]);
  });

  it('asks questions that stand alone', () => {
    expect(all.map(({ q }) => q.txt.trim()).filter((t) => /^(and|also|so|then|but)\b|\bthat supervisor\b/i.test(t))).toEqual([]);
  });

  it('never repeats a question', () => {
    const seen = all.map(({ q }) => q.txt.trim());
    expect(seen.filter((t, i) => seen.indexOf(t) !== i)).toEqual([]);
  });

  it('opens each unit with an overview that is also practised', () => {
    for (const unit of course.units.slice(1)) {
      const first = unit.lessons[0]!.modules[0]!;
      expect(first.name, unit.name).toMatch(/ overview$/);
      expect(first.exercises?.length, unit.name).toBeGreaterThan(0);
    }
    expect(course.units[0]!.lessons[0]!.modules.some((m) => m.name === 'Course overview' && m.exercises?.length)).toBe(true);
  });

  it('practises in more than one way', () => {
    expect([...new Set(all.map(({ q }) => q.type))].sort()).toEqual(['bool', 'gap', 'mc', 'sort']);
  });
});
