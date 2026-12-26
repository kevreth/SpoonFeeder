import { describe, expect, it } from 'vitest';
import { checkFacts, factTable, joinSharedFacts, joinStateFacts, renderValue } from '../../main/course/compose/facts';
import type { SharedFacts, StateFacts } from '../../main/course/compose/types';

// Invented facts and states; nothing here is a real rule.
const shared: SharedFacts = {
  'tyre.depth': { statement: 'Least tread depth', type: 'number', unit: 'mm', federal: { value: 3, source: 'rule 1' } },
  'horn.range': { statement: 'Horn pressure', type: 'range', unit: 'psi' },
};
const state = (facts: StateFacts['facts'], own?: StateFacts['own']): StateFacts => ({ manual: 'Manual', own, facts });
const ok = { status: 'same', source: 's' } as const;

describe('renderValue', () => {
  it.each([
    [{ type: 'number', unit: 'psi' }, 3, '3 psi'],
    [{ type: 'number' }, 1997, '1997'],
    [{ type: 'number', unit: 'pounds' }, 80000, '80,000 pounds'],
    [{ type: 'number', unit: 'feet' }, 53, '53 feet'],
    [{ type: 'range', unit: 'psi' }, [20, 45], '20 to 45 psi'],
    [{ type: 'yesno' }, false, 'no'],
    [{ type: 'choice' }, 'L', 'L'],
    [{ type: 'set' }, ['red', 'blue', 'green'], 'red, blue and green'],
  ])('renders %o %s', (def, value, text) => {
    expect(renderValue({ statement: '', ...def } as never, value)).toBe(text);
  });
});

describe('checkFacts', () => {
  const problems = (facts: StateFacts['facts'], own?: StateFacts['own']) => checkFacts(shared, state(facts, own)).join('\n');

  it('accepts a complete state file', () => {
    expect(problems({ 'tyre.depth': ok, 'horn.range': { status: 'differs', value: [1, 2], source: 's' } })).toBe('');
  });
  it('needs a source for every checked status', () => {
    expect(problems({ 'tyre.depth': { status: 'same' } })).toContain('tyre.depth: no source');
  });
  it('needs no source for an unverified fact', () => {
    expect(problems({ 'tyre.depth': { status: 'unverified' } })).toBe('');
  });
  it('rejects "same" where there is no federal value', () => {
    expect(problems({ 'horn.range': ok })).toContain('horn.range: "same" needs a federal value');
  });
  it('rejects "differs" without a value', () => {
    expect(problems({ 'tyre.depth': { status: 'differs', source: 's' } })).toContain('tyre.depth: "differs" needs a value');
  });
  it.each([
    ['tyre.depth', '4'],
    ['horn.range', [1]],
    ['horn.range', [5, 2]],
  ])('rejects a value of the wrong type for %s: %o', (id, value) => {
    expect(problems({ [id]: { status: 'differs', value, source: 's' } })).toContain(`${id}: the value does not match`);
  });
  it('rejects an unknown status', () => {
    expect(problems({ 'tyre.depth': { status: 'maybe' as never, source: 's' } })).toContain('unknown status "maybe"');
  });
  it('rejects a fact that is defined nowhere', () => {
    expect(problems({ 'no.such': ok })).toContain('no.such: no such fact');
  });
  it('rejects a state fact that reuses a shared ID', () => {
    expect(problems({}, { 'tyre.depth': shared['tyre.depth'] })).toContain('tyre.depth: already a shared fact');
  });
  it('accepts a fact of the state’s own', () => {
    const own = { 'x.fee': { statement: 'Fee', type: 'number', unit: 'dollars' } } as const;
    expect(problems({ 'x.fee': { status: 'differs', value: 5, source: 's' } }, own)).toBe('');
  });
});

describe('factTable', () => {
  const rows = factTable(shared, {
    aa: state({ 'tyre.depth': ok, 'horn.range': { status: 'differs', value: [1, 2], source: 's' } }),
    bb: state({ 'tyre.depth': { status: 'differs', value: 4, source: 's' }, 'horn.range': { status: 'not_applicable', source: 's' } }),
  });
  it('shows the federal value and each state', () => {
    expect(rows[0]).toEqual({ id: 'tyre.depth', federal: '3 mm', states: { aa: '3 mm', bb: '4 mm' }, differs: true });
  });
  it('shows a status where there is no value, and ignores it when comparing', () => {
    expect(rows[1]).toEqual({ id: 'horn.range', federal: '-', states: { aa: '1 to 2 psi', bb: 'not_applicable' }, differs: false });
  });
});

describe('joinSharedFacts', () => {
  const a = { 'a.one': shared['tyre.depth'] };
  const b = { 'b.one': shared['horn.range'] };

  it('puts the facts of several files together', () => {
    expect(joinSharedFacts([a, b])).toEqual({ 'a.one': a['a.one'], 'b.one': b['b.one'] });
  });

  it('fails on a fact defined in two files', () => {
    expect(() => joinSharedFacts([a, a])).toThrow('a.one is defined twice');
  });
});

describe('joinStateFacts', () => {
  const own = { 'x.own': shared['tyre.depth'] };

  it('takes the manual once and puts facts and own facts together', () => {
    const joined = joinStateFacts([{ manual: 'M' }, { facts: { 'a.one': ok } }, { facts: { 'b.one': ok }, own }]);
    expect(joined).toEqual({ manual: 'M', own, facts: { 'a.one': ok, 'b.one': ok } });
  });

  it('fails on a fact answered twice, or without a manual', () => {
    expect(() => joinStateFacts([{ manual: 'M' }, { facts: { 'a.one': ok } }, { facts: { 'a.one': ok } }])).toThrow('a.one is answered twice');
    expect(() => joinStateFacts([{ facts: { 'a.one': ok } }])).toThrow('no file names the manual');
  });

  it('fails on two manuals and on an own fact defined twice', () => {
    expect(() => joinStateFacts([{ manual: 'M' }, { manual: 'N' }])).toThrow('the manual is named twice');
    expect(() => joinStateFacts([{ manual: 'M', own }, { own }])).toThrow('x.own is defined twice');
  });
});
