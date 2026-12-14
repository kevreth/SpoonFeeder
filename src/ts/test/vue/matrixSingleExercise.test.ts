import { describe, it, expect } from 'vitest';
import type { VueWrapper } from '@vue/test-utils';
import MatrixSingleExercise from '../../../vue/components/exercise/MatrixSingleExercise.vue';
import { MATRIX_SINGLE } from '../../main/slidetype/index';
import {
  answerEvents,
  click,
  isAnswered,
  makeSlide,
  mountExercise,
  mountRestored,
} from './exerciseHarness';

const slide = () =>
  makeSlide(MATRIX_SINGLE(), {
    txt: 'Classify',
    o: ['first', 'second'],
    cols: ['Yes', 'No'],
    ans: ['Yes', 'No'],
  });
const radio = (w: VueWrapper, r: number, c: number) =>
  w.get(`[data-cy="cell-${r}-${c}"] .sf-radio`).classes();

describe('MatrixSingleExercise', () => {
  it('finishes only when every row has a choice, and a row keeps the last one', async () => {
    const w = await mountExercise(MatrixSingleExercise, slide());
    await click(w, 'cell-0-1', 'cell-0-0');
    expect(radio(w, 0, 0)).toContain('sf-radio--on');
    expect(radio(w, 0, 1)).not.toContain('sf-radio--on');
    expect(isAnswered(w)).toBe(false);
    await click(w, 'cell-1-1');
    expect(answerEvents(w)).toEqual([{ selected: ['Yes', 'No'], correct: true }]);
    expect(radio(w, 1, 1)).toContain('sf-radio--correct');
    expect(isAnswered(w)).toBe(true);
  });

  it('marks a wrong row and reveals its answer', async () => {
    const w = await mountExercise(MatrixSingleExercise, slide());
    await click(w, 'cell-0-1', 'cell-1-1');
    expect(answerEvents(w)).toEqual([{ selected: ['No', 'No'], correct: false }]);
    expect(radio(w, 0, 1)).toContain('sf-radio--incorrect');
    expect(radio(w, 0, 0)).toContain('sf-radio--reveal');
    expect(radio(w, 1, 1)).toContain('sf-radio--correct');
  });

  it('is locked after answering', async () => {
    const w = await mountExercise(MatrixSingleExercise, slide());
    await click(w, 'cell-0-0', 'cell-1-1', 'cell-0-1', 'continue');
    expect(answerEvents(w)).toHaveLength(1);
    expect(radio(w, 0, 0)).toContain('sf-radio--on');
    expect(w.emitted('continue')).toHaveLength(1);
  });

  it('restores a saved answer without emitting again', async () => {
    const w = await mountRestored(MatrixSingleExercise, slide(), ['No', 'No']);
    expect(radio(w, 0, 1)).toContain('sf-radio--incorrect');
    expect(isAnswered(w)).toBe(true);
    expect(answerEvents(w)).toEqual([]);
  });

  it('stays unanswered when nothing was saved', async () => {
    const w = await mountRestored(MatrixSingleExercise, slide(), '');
    expect(isAnswered(w)).toBe(false);
  });
});
