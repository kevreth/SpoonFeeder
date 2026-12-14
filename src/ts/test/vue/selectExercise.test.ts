import { describe, it, expect } from 'vitest';
import SelectExercise from '../../../vue/components/exercise/SelectExercise.vue';
import { SELECT } from '../../main/slidetype/index';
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
  makeSlide(SELECT(), { inst: 'Select two.', txt: 'one two three four', ans: [2, 3] });

describe('SelectExercise', () => {
  it('shows the instruction and toggles words before Done', async () => {
    const w = await mountExercise(SelectExercise, slide());
    expect(w.text()).toContain('Select two.');
    await click(w, 'word-1');
    expect(classesOf(w, 'word-1')).toContain('sf-word--selected');
    await click(w, 'word-1');
    expect(classesOf(w, 'word-1')).not.toContain('sf-word--selected');
    expect(isAnswered(w)).toBe(false);
  });

  it('submits word numbers in order for a correct answer', async () => {
    const w = await mountExercise(SelectExercise, slide());
    await click(w, 'word-3', 'word-2', 'done');
    expect(answerEvents(w)).toEqual([{ selected: [2, 3], correct: true }]);
    expect(classesOf(w, 'word-2')).toContain('sf-word--correct');
    expect(isAnswered(w)).toBe(true);
  });

  it('marks correct, wrong and missed words', async () => {
    const w = await mountExercise(SelectExercise, slide());
    await click(w, 'word-2', 'word-4', 'done');
    expect(answerEvents(w)).toEqual([{ selected: [2, 4], correct: false }]);
    expect(classesOf(w, 'word-2')).toContain('sf-word--correct');
    expect(classesOf(w, 'word-4')).toContain('sf-word--incorrect');
    expect(classesOf(w, 'word-3')).toContain('sf-word--missed');
    expect(classesOf(w, 'word-1')).toEqual(['sf-word']);
  });

  it('is locked after answering', async () => {
    const w = await mountExercise(SelectExercise, slide());
    await click(w, 'word-2', 'done', 'word-3', 'done', 'continue');
    expect(answerEvents(w)).toHaveLength(1);
    expect(classesOf(w, 'word-3')).toContain('sf-word--missed');
    expect(w.emitted('continue')).toHaveLength(1);
  });

  it('restores a saved answer without emitting again', async () => {
    const w = await mountRestored(SelectExercise, slide(), [2, 4]);
    expect(classesOf(w, 'word-4')).toContain('sf-word--incorrect');
    expect(isAnswered(w)).toBe(true);
    expect(answerEvents(w)).toEqual([]);
  });

  it('restores an answer submitted with nothing selected', async () => {
    const w = await mountRestored(SelectExercise, slide(), []);
    expect(isAnswered(w)).toBe(true);
    expect(classesOf(w, 'word-2')).toContain('sf-word--missed');
  });

  it('stays unanswered when nothing was saved', async () => {
    const w = await mountRestored(SelectExercise, slide(), '');
    expect(isAnswered(w)).toBe(false);
  });
});
