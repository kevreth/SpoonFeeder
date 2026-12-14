import { describe, it, expect } from 'vitest';
import type { VueWrapper } from '@vue/test-utils';
import GapExercise from '../../../vue/components/exercise/GapExercise.vue';
import { GAP } from '../../main/slidetype/index';
import {
  answerEvents,
  classesOf,
  click,
  isAnswered,
  makeSlide,
  mountExercise,
  mountRestored,
} from './exerciseHarness';

const slide = () => makeSlide(GAP(), { txt: 'one (1) two (2)', ans: ['red', 'blue'] });
const slot = (w: VueWrapper, j: number) => w.get(`[data-cy="slot-${j}"]`).text();
const remaining = (w: VueWrapper) => w.get('[data-cy="remaining"]').text();

describe('GapExercise', () => {
  it('finishes once every slot is filled correctly', async () => {
    const w = await mountExercise(GapExercise, slide());
    await click(w, 'token-0', 'slot-0');
    expect(remaining(w)).toBe('1');
    expect(isAnswered(w)).toBe(false);
    await click(w, 'token-1', 'slot-1');
    expect(answerEvents(w)).toEqual([{ selected: ['red', 'blue'], correct: true }]);
    expect(classesOf(w, 'slot-0')).toContain('sf-gap-slot--correct');
    expect(w.get('[data-cy="gap-summary"]').text()).toContain('100%');
    expect(isAnswered(w)).toBe(true);
  });

  it('marks wrong slots, shows the right words there and scores them', async () => {
    const w = await mountExercise(GapExercise, slide());
    await click(w, 'token-1', 'slot-0', 'token-0', 'slot-1');
    expect(answerEvents(w)).toEqual([{ selected: ['blue', 'red'], correct: false }]);
    expect(classesOf(w, 'slot-0')).toContain('sf-gap-slot--incorrect');
    expect(slot(w, 0)).toBe('red');
    expect(slot(w, 1)).toBe('blue');
    expect(w.get('[data-cy="gap-summary"]').text()).toContain('Number correct: 0');
  });

  it('returns a placed token to the pool', async () => {
    const w = await mountExercise(GapExercise, slide());
    await click(w, 'token-0', 'slot-0', 'slot-0');
    expect(slot(w, 0)).toBe('');
    expect(remaining(w)).toBe('2');
  });

  it('drops a pick on a second click, and ignores an empty slot then', async () => {
    const w = await mountExercise(GapExercise, slide());
    await click(w, 'token-0');
    expect(classesOf(w, 'token-0')).toContain('sf-token--picked');
    await click(w, 'token-0', 'slot-0');
    expect(remaining(w)).toBe('2');
  });

  it('is locked after answering', async () => {
    const w = await mountExercise(GapExercise, slide());
    await click(w, 'token-0', 'slot-0', 'token-1', 'slot-1', 'slot-0', 'token-0', 'continue');
    expect(answerEvents(w)).toHaveLength(1);
    expect(slot(w, 0)).toBe('red');
    expect(w.emitted('continue')).toHaveLength(1);
  });

  it('restores a saved answer without emitting again', async () => {
    const w = await mountRestored(GapExercise, slide(), ['blue', 'red']);
    expect(classesOf(w, 'slot-0')).toContain('sf-gap-slot--incorrect');
    expect(slot(w, 0)).toBe('red');
    expect(remaining(w)).toBe('0');
    expect(isAnswered(w)).toBe(true);
    expect(answerEvents(w)).toEqual([]);
  });

  it('stays unanswered when nothing was saved', async () => {
    const w = await mountRestored(GapExercise, slide(), '');
    expect(isAnswered(w)).toBe(false);
    expect(remaining(w)).toBe('2');
  });
});
