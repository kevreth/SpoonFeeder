import { describe, expect, it } from 'vitest';
import { composeCourse, joinUnits, type ComposeInput } from '../../main/course/compose/compose';
import type { SharedFacts, StateFacts } from '../../main/course/compose/types';

// Invented facts and states; nothing here is a real rule.
const shared: SharedFacts = {
  'tyre.depth': { statement: 'Least tread depth', type: 'number', unit: 'mm', federal: { value: 3, source: 'rule 1' } },
  'horn.needed': { statement: 'A horn is required', type: 'yesno', federal: { value: true, source: 'rule 2' } },
};
const state = (facts: StateFacts['facts'] = {}): StateFacts => ({
  manual: 'Manual',
  facts: { 'tyre.depth': { status: 'same', source: 's' }, 'horn.needed': { status: 'same', source: 's' }, ...facts },
});
type Slide = Record<string, unknown>;
const common = (exercises: Slide[], inst: Slide[] = []) => ({
  name: 'Shared',
  units: [{ name: 'U', lessons: [{ name: 'L', modules: [{ name: 'M', inst, exercises }] }] }],
});
const shown = (...slides: Slide[]) => slides.map((slide) => Object.fromEntries(Object.entries(slide).filter(([k]) => k !== 'src')));
const mc: Slide = { type: 'mc', key: 'depth', txt: 'Least depth?', o: ['{{tyre.depth}}', '9 mm'], ans: '{{tyre.depth}}' };
const plain: Slide = { type: 'bool', src: 'Invented rule 3', txt: 'Tyres are round.', ans: 'yes' };

const compose = (over: Partial<ComposeInput> = {}) =>
  composeCourse({ common: common([mc, plain]), overlay: { name: 'State course' }, shared, state: state(), ...over });
const exercises = (course: Record<string, unknown>, unit = 0): Slide[] =>
  (course.units as never as { lessons: { modules: { exercises: Slide[] }[] }[] }[])[unit].lessons[0].modules[0].exercises;

describe('composeCourse', () => {
  it('takes the course name from the overlay', () => {
    expect(compose().name).toBe('State course');
  });

  it('fills placeholders and removes source-only fields', () => {
    expect(exercises(compose())[0]).toEqual({ type: 'mc', txt: 'Least depth?', o: ['3 mm', '9 mm'], ans: '3 mm' });
  });

  it('uses the state value where the state differs', () => {
    const s = state({ 'tyre.depth': { status: 'differs', value: 4, source: 's' } });
    expect(exercises(compose({ state: s }))[0].o).toEqual(['4 mm', '9 mm']);
  });

  it('fills a yes/no fact as yes or no', () => {
    const slide = { type: 'bool', txt: 'A horn is required.', ans: '{{horn.needed}}' };
    expect(exercises(compose({ common: common([slide]) }))[0].ans).toBe('yes');
  });

  it('fills a wrong value and checks it against the real one', () => {
    const slide = { type: 'bool', txt: 'The least is {{tyre.depth wrong=9}}.', ans: 'no' };
    expect(exercises(compose({ common: common([slide]) }))[0].txt).toBe('The least is 9 mm.');
    const s = state({ 'tyre.depth': { status: 'differs', value: 9, source: 's' } });
    expect(() => compose({ common: common([slide]), state: s })).toThrow('wrong value 9 mm is the correct value');
  });

  it('fails when a wrong option equals the correct one', () => {
    const s = state({ 'tyre.depth': { status: 'differs', value: 9, source: 's' } });
    expect(() => compose({ state: s })).toThrow('two options read "9 mm"');
  });

  it('leaves out a question on a fact that does not apply', () => {
    const s = state({ 'tyre.depth': { status: 'not_applicable', source: 's' } });
    expect(exercises(compose({ state: s }))).toEqual(shown(plain));
  });

  it('leaves out a slide that needs an omitted fact without naming it in the text', () => {
    const slide = { type: 'info', txt: 'Sound the horn.', needs: ['horn.needed'] };
    const s = state({ 'horn.needed': { status: 'not_applicable', source: 's' } });
    expect(exercises(compose({ common: common([slide, plain]), state: s }))).toEqual(shown(plain));
  });

  it('drops a unit that omissions have emptied', () => {
    const s = state({ 'tyre.depth': { status: 'not_applicable', source: 's' } });
    expect(compose({ common: common([mc]), state: s }).units).toEqual([]);
  });

  it('fails on an unverified fact', () => {
    expect(() => compose({ state: state({ 'tyre.depth': { status: 'unverified' } }) })).toThrow('tyre.depth is unverified');
  });

  it('fails on a fact the state has no entry for', () => {
    const s: StateFacts = { manual: 'Manual', facts: {} };
    expect(() => compose({ state: s })).toThrow('tyre.depth has no entry for this state');
  });

  it('fails on a fact that does not exist, and on a malformed placeholder', () => {
    expect(() => compose({ common: common([{ type: 'info', txt: '{{no.such}}' }]) })).toThrow('no.such: no such fact');
    expect(() => compose({ common: common([{ type: 'info', txt: '{{tyre depth}}' }]) })).toThrow('malformed placeholder');
  });
});

describe('provenance', () => {
  it('removes src, which is source only', () => {
    expect(exercises(compose())[1]).toEqual({ type: 'bool', txt: 'Tyres are round.', ans: 'yes' });
  });

  it('keeps src and a fact together', () => {
    const slide = { ...mc, src: 'Invented rule 1' };
    expect(exercises(compose({ common: common([slide]) }))[0]).not.toHaveProperty('src');
  });

  it('fails on a slide that uses no fact and names no source', () => {
    const slide = { type: 'bool', txt: 'Tyres are round.', ans: 'yes' };
    expect(() => compose({ common: common([slide]) })).toThrow('no fact and no src: "Tyres are round."');
  });

  it('counts needs as using a fact', () => {
    const slide = { type: 'info', txt: 'Sound the horn.', needs: ['horn.needed'] };
    expect(() => compose({ common: common([slide]) })).not.toThrow();
  });
});

describe('repeats', () => {
  it('fails on two slides with the same text', () => {
    expect(() => compose({ common: common([plain, { ...plain }]) })).toThrow('slide text repeated: "Tyres are round."');
  });

  it('ignores case, spacing and markup when comparing text', () => {
    const again = { ...plain, txt: ' tyres  ARE *round*.\n' };
    expect(() => compose({ common: common([plain, again]) })).toThrow('slide text repeated');
  });

  it('fails on a lesson and a module with the same name', () => {
    const c = common([plain]);
    c.units[0].lessons[0].name = 'M';
    expect(() => compose({ common: c })).toThrow('division name repeated: "M"');
  });

  it('fails on a repeat that comes from an overlay', () => {
    const change = { op: 'add', at: ['U', 'L', 'M'], list: 'exercises', item: { ...plain } };
    expect(() => compose({ overlay: { name: 'S', changes: [change] } })).toThrow('slide text repeated');
  });

  it('does not count a slide that an overlay removed', () => {
    const second = { ...plain, key: 'dup' };
    const course = compose({ common: common([plain, second]), overlay: { name: 'S', changes: [{ op: 'remove', key: 'dup' }] } });
    expect(exercises(course)).toHaveLength(1);
  });
});

describe('joinUnits', () => {
  const unit = (name: string) => ({ name, lessons: [{ name: `${name} L`, modules: [{ name: `${name} M`, exercises: [plain] }] }] });

  it('puts the units under one course name, in the order given', () => {
    expect(joinUnits('CDL', [unit('B'), unit('A')])).toEqual({ name: 'CDL', units: [unit('B'), unit('A')] });
  });

  it('fails on two units with one name', () => {
    expect(() => joinUnits('CDL', [unit('A'), unit('A')])).toThrow('unit "A" is defined twice');
  });

  it('fails on something that is not a unit', () => {
    expect(() => joinUnits('CDL', [{ lessons: [] }])).toThrow('a unit file has no name');
  });
});

describe('placeholders', () => {
  it('fails on a malformed one beside a good one', () => {
    const slide = { type: 'info', txt: '{{tyre.depth}} and {{tyre depth}}' };
    expect(() => compose({ common: common([slide]) })).toThrow('malformed placeholder');
  });
});

describe('overlay changes', () => {
  const change = (...changes: object[]) => compose({ overlay: { name: 'S', changes } });
  const added = { type: 'bool', src: 'Invented rule 4', txt: 'Added.', ans: 'yes' };

  it('replaces a shared slide by its key', () => {
    expect(exercises(change({ op: 'replace', key: 'depth', item: added }))).toEqual(shown(added, plain));
  });

  it('removes a shared slide by its key', () => {
    expect(exercises(change({ op: 'remove', key: 'depth' }))).toEqual(shown(plain));
  });

  it('adds a slide to a module', () => {
    const course = change({ op: 'add', at: ['U', 'L', 'M'], list: 'exercises', item: added });
    expect(exercises(course)[2]).toEqual(shown(added)[0]);
  });

  it('adds a unit first, and fills its placeholders', () => {
    const unit = {
      name: 'Own',
      lessons: [{ name: 'Own L', modules: [{ name: 'Own M', exercises: [{ type: 'bool', txt: '{{tyre.depth}}', ans: 'yes' }] }] }],
    };
    const course = change({ op: 'add', at: [], first: true, item: unit });
    expect(exercises(course, 0)[0].txt).toBe('3 mm');
  });

  it('replaces and removes a division by its name path', () => {
    const module = { name: 'N', exercises: [added] };
    expect(exercises(change({ op: 'replace', at: ['U', 'L', 'M'], item: module }))).toEqual(shown(added));
    expect(change({ op: 'remove', at: ['U'] }).units).toEqual([]);
  });

  it.each([
    [{ op: 'remove', key: 'nope' }, 'no slide has the key "nope"'],
    [{ op: 'remove', at: ['U', 'Nope'] }, 'no division "U / Nope"'],
    [{ op: 'rename', key: 'depth' }, 'unknown operation "rename"'],
    [{ op: 'add', at: ['U', 'L', 'M'], item: added }, 'say which list'],
  ])('fails on %o', (bad, message) => {
    expect(() => change(bad)).toThrow(message as string);
  });

  it('fails on two slides with one key', () => {
    expect(() => compose({ common: common([mc, { ...mc, txt: 'Again?' }]) })).toThrow('the key "depth" is used twice');
  });

  it('fails on a name path that matches two divisions', () => {
    const c = common([plain]);
    c.units.push(c.units[0]);
    expect(() => compose({ common: c, overlay: { name: 'S', changes: [{ op: 'remove', at: ['U'] }] } })).toThrow('matches 2');
  });

  it('leaves the shared source untouched', () => {
    const source = common([mc, plain]);
    const before = JSON.stringify(source);
    compose({ common: source, overlay: { name: 'S', changes: [{ op: 'remove', key: 'depth' }] } });
    expect(JSON.stringify(source)).toBe(before);
  });
});
