import { describe, it, expect } from 'vitest';
import type { VueWrapper } from '@vue/test-utils';
import MatrixMultiExercise from '../../../vue/components/exercise/MatrixMultiExercise.vue';
import { MATRIX_MULTI } from '../../main/slidetype/index';
import {
  answerEvents,
  click,
  isAnswered,
  makeSlide,
  mountExercise,
  mountRestored,
} from './exerciseHarness';

const slide = () =>
  makeSlide(MATRIX_MULTI(), {
    txt: 'Which apply',
    o: ['first', 'second'],
    cols: ['Renal', 'Cardio'],
    ans: ['Renal,Cardio', 'Cardio'],
  });
const box = (w: VueWrapper, r: number, c: number) =>
  w.get(`[data-cy="cell-${r}-${c}"] .sf-check`).classes();

describe('MatrixMultiExercise', () => {
  it('saves column names in canonical order for a correct answer', async () => {
    const w = await mountExercise(MatrixMultiExercise, slide());
    await click(w, 'cell-0-0', 'cell-0-1', 'cell-1-1', 'done');
    expect(answerEvents(w)).toEqual([{ selected: ['Cardio,Renal', 'Cardio'], correct: true }]);
    expect(box(w, 0, 0)).toContain('sf-check--correct');
    expect(isAnswered(w)).toBe(true);
  });

  it('toggles a cell off, and submits a row with no choice as empty', async () => {
    const w = await mountExercise(MatrixMultiExercise, slide());
    await click(w, 'cell-1-0', 'cell-1-0', 'cell-0-0', 'done');
    expect(answerEvents(w)).toEqual([{ selected: ['Renal', ''], correct: false }]);
  });

  it('marks a wrong cell', async () => {
    const w = await mountExercise(MatrixMultiExercise, slide());
    await click(w, 'cell-1-0', 'done');
    expect(box(w, 1, 0)).toContain('sf-check--incorrect');
  });

  it('is locked after answering', async () => {
    const w = await mountExercise(MatrixMultiExercise, slide());
    await click(w, 'cell-0-0', 'done', 'cell-0-1', 'continue');
    expect(answerEvents(w)).toHaveLength(1);
    expect(box(w, 0, 1)).not.toContain('sf-check--on');
    expect(w.find('[data-cy="done"]').exists()).toBe(false);
    expect(w.emitted('continue')).toHaveLength(1);
  });

  it('restores a saved answer, including an empty row, without emitting again', async () => {
    const w = await mountRestored(MatrixMultiExercise, slide(), ['Cardio,Renal', '']);
    expect(box(w, 0, 0)).toContain('sf-check--correct');
    expect(box(w, 1, 1)).not.toContain('sf-check--on');
    expect(isAnswered(w)).toBe(true);
    expect(answerEvents(w)).toEqual([]);
  });

  it('stays unanswered when nothing was saved', async () => {
    const w = await mountRestored(MatrixMultiExercise, slide(), '');
    expect(isAnswered(w)).toBe(false);
  });
});
