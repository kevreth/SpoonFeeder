import { describe, it, expect } from 'vitest';
import type { VueWrapper } from '@vue/test-utils';
import BinsExercise from '../../../vue/components/exercise/BinsExercise.vue';
import { BINS } from '../../main/slidetype/index';
import {
  answerEvents,
  classesOf,
  click,
  isAnswered,
  makeSlide,
  mountExercise,
  mountRestored,
} from './exerciseHarness';

const slide = () =>
  makeSlide(BINS(), {
    txt: 'Sort them',
    o: ['apple', 'carrot'],
    bins: ['Fruit', 'Veg'],
    ans: ['Fruit', 'Veg'],
  });
const bin = (w: VueWrapper, b: number) => w.get(`[data-cy="bin-${b}"]`).text();
const remaining = (w: VueWrapper) => w.get('[data-cy="remaining"]').text();

describe('BinsExercise', () => {
  it('finishes once every item is placed correctly', async () => {
    const w = await mountExercise(BinsExercise, slide());
    await click(w, 'token-0', 'bin-0');
    expect(remaining(w)).toBe('1');
    expect(isAnswered(w)).toBe(false);
    await click(w, 'token-1', 'bin-1');
    expect(answerEvents(w)).toEqual([{ selected: ['Fruit', 'Veg'], correct: true }]);
    expect(classesOf(w, 'token-0')).toContain('sf-token--correct');
    expect(w.get('[data-cy="bins-summary"]').text()).toContain('100%');
    expect(isAnswered(w)).toBe(true);
  });

  it('marks misplaced items and scores them', async () => {
    const w = await mountExercise(BinsExercise, slide());
    await click(w, 'token-0', 'bin-1', 'token-1', 'bin-1');
    expect(answerEvents(w)).toEqual([{ selected: ['Veg', 'Veg'], correct: false }]);
    expect(classesOf(w, 'token-0')).toContain('sf-token--incorrect');
    expect(classesOf(w, 'token-1')).toContain('sf-token--correct');
    expect(w.get('[data-cy="bins-summary"]').text()).toContain('50%');
  });

  it('returns a placed item to the pool', async () => {
    const w = await mountExercise(BinsExercise, slide());
    await click(w, 'token-0', 'bin-0', 'token-0');
    expect(bin(w, 0)).toBe('');
    expect(remaining(w)).toBe('2');
  });

  it('drops a pick on a second click, and ignores a bin then', async () => {
    const w = await mountExercise(BinsExercise, slide());
    await click(w, 'token-0', 'token-0', 'bin-0');
    expect(remaining(w)).toBe('2');
  });

  it('is locked after answering', async () => {
    const w = await mountExercise(BinsExercise, slide());
    await click(w, 'token-0', 'bin-0', 'token-1', 'bin-1', 'token-0', 'bin-1', 'continue');
    expect(answerEvents(w)).toHaveLength(1);
    expect(bin(w, 0)).toBe('apple');
    expect(w.emitted('continue')).toHaveLength(1);
  });

  it('restores a saved answer without emitting again', async () => {
    const w = await mountRestored(BinsExercise, slide(), ['Veg', 'Veg']);
    expect(bin(w, 1)).toContain('apple');
    expect(classesOf(w, 'token-0')).toContain('sf-token--incorrect');
    expect(isAnswered(w)).toBe(true);
    expect(answerEvents(w)).toEqual([]);
  });

  it('stays unanswered when nothing was saved', async () => {
    const w = await mountRestored(BinsExercise, slide(), '');
    expect(isAnswered(w)).toBe(false);
    expect(remaining(w)).toBe('2');
  });
});
