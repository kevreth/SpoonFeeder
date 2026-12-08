import { describe, expect, it } from 'vitest';
import { navSummary } from '../../main/course/section/navSummary';
import type { SectionRange, SlideInterface } from '../../main/course/index';
import type { ISummaryLine } from '../../main/course/score/summaryLine';

const slides = ['c', 'u', 'l', 'm1', 'q1', 'm2', 'q2'].map((txt) => ({ txt }) as SlideInterface);
const range = (path: number[], start: number, end: number): SectionRange => ({ path, start, end });
const sections = [
  range([], 0, 7),
  range([0], 1, 7),
  range([0, 0], 2, 7),
  range([0, 0, 0], 3, 5),
  range([0, 0, 1], 5, 7),
];
const line = (path: number[], score: number, complete: number, children: ISummaryLine[] = []) =>
  ({ path, score, complete, pctCorrect: `${complete ? (100 * score) / complete : 0}%`, children }) as ISummaryLine;
const summary = line([], 1, 2, [line([0], 1, 2, [line([0, 0], 1, 2, [line([0, 0, 0], 1, 1), line([0, 0, 1], 0, 0)])])]);
const saves = (...txt: string[]) => txt.map((t) => ({ txt: t, cont: true }));

describe('navSummary', () => {
  it('is all dashes until a module is complete', () => {
    const rows = navSummary(slides, sections, saves('c', 'u', 'l', 'm1'), summary);
    expect(rows.done).toBe('');
    expect(rows.rows.map((r) => [r.position, r.score, r.completion])).toEqual(Array(4).fill(['–', '–', '–']));
  });

  it('shows the last completed module and what contains it', () => {
    const { done, rows } = navSummary(slides, sections, saves('c', 'u', 'l', 'm1', 'q1'), summary);
    expect(done).toBe('0.0.0');
    expect(rows.map((r) => [r.level, r.position, r.score, r.completion])).toEqual([
      ['crs', '–', '50%', '71%'],
      ['unt', '1/1', '50%', '67%'],
      ['les', '1/1', '50%', '60%'],
      ['mod', '1/2', '100%', '100%'],
    ]);
  });

  it('follows the module the learner is in, before it is finished', () => {
    const { done, rows } = navSummary(slides, sections, saves('c', 'u', 'l', 'm1'), summary, 'q1');
    expect(done).toBe('');
    expect(rows[3]).toMatchObject({ position: '1/2', score: '100%', completion: '50%' });
  });

  it('shows no score for a module with no answered questions', () => {
    const { rows } = navSummary(slides, sections, saves('c', 'u', 'l', 'm1', 'q1', 'm2', 'q2'), summary);
    expect(rows[3]).toMatchObject({ position: '2/2', score: '–', completion: '100%' });
  });
});
